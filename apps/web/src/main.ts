import './styles.css';
import type { ComponentObservation, PhysicsAssessment, PhotoInput, VisionObservations } from '../../../packages/core/src/index';
import type { EstimatedBoardScene } from './board-scene';

type Side = 'top' | 'bottom';
type View = 'photo' | 'redraw' | 'three';
interface LocalPhoto { input: PhotoInput; objectUrl: string; name: string; width: number; height: number; bytes: number }
interface ServiceStatus {
  vision: { configured: boolean; provider: string; model: string | null };
  physics: { configured: boolean };
  limits: { maxImages: number; maxImageBytes: number };
  version: string;
}
interface AnalysisResponse {
  id: string;
  createdAt: string;
  vision: { provider: string; model: string; observations: VisionObservations };
  physics: PhysicsAssessment;
}

const icons = {
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 16V4m-4 4 4-4 4 4M4 15v5h16v-5"/></svg>',
  board: '<svg viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="15" y="13" width="50" height="54" rx="5"/><rect x="29" y="28" width="22" height="21" rx="2"/><path d="M34 20v8m12-8v8m-12 21v10m12-10v10M21 34h8m-8 10h8m22-10h8m-8 10h8"/><circle cx="22" cy="20" r="1.5"/><circle cx="58" cy="60" r="1.5"/></svg>',
  inspect: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5M7 10.5h7m-3.5-3.5v7"/></svg>',
};
const kindLabels: Record<ComponentObservation['kind'], string> = {
  resistor: 'Điện trở', capacitor: 'Tụ điện', inductor: 'Cuộn cảm', diode: 'Diode', transistor: 'Transistor',
  ic: 'IC', connector: 'Đầu nối', testpoint: 'Điểm đo', unknown: 'Chưa xác định',
};
const kindSymbols: Record<ComponentObservation['kind'], string> = {
  resistor: 'R', capacitor: 'C', inductor: 'L', diode: 'D', transistor: 'Q', ic: 'IC', connector: 'J', testpoint: 'TP', unknown: '?',
};
const confidenceLabels = { low: 'Thấp', medium: 'Vừa', high: 'Cao' };
const connectionLabels = { observed: 'Quan sát từ ảnh', inferred: 'Suy luận', unknown: 'Chưa rõ' };
const findingLabels = { discoloration: 'Biến màu', corrosion: 'Ăn mòn', solder_issue: 'Mối hàn nghi vấn', uncertain: 'Cần kiểm tra' };
const physicsInputLabels: Record<string, string> = {
  supported_circuit_family: 'Loại mạch được hỗ trợ',
  verified_topology_with_evidence: 'Sơ đồ kết nối đã xác nhận',
  component_parameters_with_evidence: 'Thông số linh kiện có bằng chứng',
  supply_voltage: 'Điện áp nguồn',
  load_condition: 'Điều kiện tải',
  positive_switching_frequency: 'Tần số chuyển mạch',
  configured_pinn_model: 'Mô hình PINN đã cấu hình',
  configured_pinn_service: 'Kết nối dịch vụ PINN',
  model_support_for_circuit_family: 'Mô hình phù hợp với loại mạch',
  verified_pinn_model_metadata_and_domain: 'Phiên bản và phạm vi mô hình đã kiểm chứng',
};
const standardPhysicsMessages = new Set([
  'Inputs are present. The PINN service must validate its model-specific prerequisites and run inference before predictions are available.',
  'PINN predictions require a configured model and verified physical inputs. Photo observations alone do not confirm faults or noise levels.',
  'A service endpoint is configured. Its model identity, version, supported domain, and required physical inputs must be validated before inference.',
  'No PINN service is configured. Vision observations are not physical fault or noise predictions.',
]);
const photos = new Map<Side, LocalPhoto>();
let activeSide: Side = 'top';
let activeView: View = 'photo';
let selectedId: string | null = null;
let analysis: AnalysisResponse | null = null;
let serviceStatus: ServiceStatus | null = null;
let busy = false;
let scene: EstimatedBoardScene | null = null;
let sceneFailed = false;
let sceneDataKey = '';
let sceneLoading = false;
let disposed = false;
let pendingRequest: AbortController | null = null;
const uploadRevisions = { top: 0, bottom: 0 };

const root = document.querySelector<HTMLDivElement>('#app');
if (!root) throw new Error('Missing app root');
root.innerHTML = `
  <header class="app-header">
    <div class="brand"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 8h22v16H5zM10 3v5m6-5v5m6-5v5M10 24v5m6-5v5m6-5v5M0 12h5m-5 8h5m22-8h5m-5 8h5"/><path d="m11 16 3 3 7-7"/></svg><span>Boardcheck</span><span>PHOTO TO INSIGHT</span></div>
    <div class="server-state" id="server-state" role="status">Đang kiểm tra dịch vụ</div>
  </header>
  <main class="page">
    <div class="intro">
      <div class="intro-copy"><p class="eyebrow">Không gian phân tích PCB</p><h1>Phân tích board từ ảnh chụp</h1><p>Nhận diện từng linh kiện, xem kết nối và giải thích theo ngữ cảnh. Mỗi suy luận luôn đi cùng bằng chứng và phần còn chưa biết.</p></div>
      <p class="privacy-note">Ảnh chỉ được gửi tới API khi bạn chọn phân tích. Khóa API được giữ trên máy chủ.</p>
    </div>
    <div id="notice" class="notice" role="status" aria-live="polite"></div>
    <div class="workspace">
      <aside>
        <section class="panel"><div class="panel-top"><h2>Ảnh board thực tế</h2><span class="section-count" id="photo-count">0 / 2</span></div>
          <div class="upload-body">
            ${(['top', 'bottom'] as Side[]).map((side) => `<div class="upload-entry"><label class="upload-card" id="upload-card-${side}"><input data-testid="upload-${side}" id="file-${side}" type="file" accept="image/png,image/jpeg,image/webp" aria-label="${side === 'top' ? 'Chọn ảnh mặt trước' : 'Chọn ảnh mặt sau'}"/><img class="upload-thumb" id="thumb-${side}" alt="Ảnh ${side === 'top' ? 'mặt trước' : 'mặt sau'} board đã chọn"/><span class="upload-placeholder">${icons.upload}<span class="upload-title">${side === 'top' ? 'Mặt trước' : 'Mặt sau'}</span><span class="upload-helper">${side === 'top' ? 'Chọn ảnh hoặc kéo thả' : 'Bổ sung nếu có'}</span></span></label><div class="upload-file-meta"><span id="meta-${side}">PNG, JPG, WebP · tối đa 5 MB</span><button class="text-button hidden" id="remove-${side}" type="button">Xóa ảnh</button></div></div>`).join('')}
            <button class="primary-button" id="analyze" data-testid="analyze-button" type="button" disabled>${icons.inspect}<span>Phân tích bằng AI</span></button>
            <p class="upload-guidance" id="upload-guidance">Thêm ít nhất một ảnh để bắt đầu.</p>
          </div>
        </section>
        <div class="capture-tips"><h3>Ảnh rõ giúp suy luận tốt hơn</h3><ul><li>Chụp vuông góc, đủ sáng, tránh lóa.</li><li>Giữ rõ chữ trên IC và mã board.</li><li>Ảnh mặt sau giúp kiểm tra đường nối.</li></ul></div>
      </aside>
      <section class="panel viewer-panel" aria-label="Khám phá board">
        <div class="viewer-toolbar"><div class="view-tabs" role="tablist" aria-label="Chế độ xem board"><button type="button" role="tab" id="tab-photo" aria-selected="true" aria-controls="viewer-stage">Ảnh gốc</button><button type="button" role="tab" id="tab-redraw" aria-selected="false" aria-controls="viewer-stage">Board dựng lại</button><button type="button" role="tab" id="tab-three" aria-selected="false" aria-controls="viewer-stage">3D</button></div><div class="side-switch" aria-label="Mặt board"><button type="button" id="side-top" aria-pressed="true" disabled>Mặt trước</button><button type="button" id="side-bottom" aria-pressed="false" disabled>Mặt sau</button></div></div>
        <div class="viewer-stage" id="viewer-stage" data-view="photo" role="tabpanel" aria-labelledby="tab-photo">
          <div class="empty-stage" id="empty-stage">${icons.board}<h2>Board của bạn bắt đầu từ một bức ảnh</h2><p>Thêm ảnh ở bên trái để xem board. Phân tích AI sẽ làm nổi bật linh kiện và các vùng cần kiểm tra.</p></div>
          <div class="image-frame" id="image-frame"><img class="board-photo" id="board-photo" alt="Ảnh board đang được phân tích"/><div class="overlays" id="overlays"></div></div>
          <div class="redraw-stage" id="redraw-stage"></div><div class="three-stage" id="three-stage"></div>
          <div class="busy-overlay" id="busy-overlay"><span class="spinner" aria-hidden="true"></span><span>Đang đọc linh kiện và dấu vết trên ảnh…</span></div>
        </div>
        <div class="viewer-footer"><span id="view-description">Chọn một linh kiện để xem bằng chứng</span><div class="legend"><span><i></i>Quan sát</span><span><i class="inferred"></i>Suy luận / chưa rõ</span></div></div>
        <div class="viewer-detail" id="component-detail"><p class="empty-detail">Chức năng và cách hoạt động của linh kiện sẽ xuất hiện tại đây sau khi phân tích.</p></div>
      </section>
      <aside class="panel observations" aria-label="Kết quả phân tích"><div class="panel-top"><h2>Linh kiện & bằng chứng</h2><span class="section-count" id="component-count">Chưa phân tích</span></div><div id="analysis-results"><div class="empty-results">${icons.inspect}Kết quả AI sẽ được đối chiếu trực tiếp với vị trí trong ảnh.</div></div></aside>
    </div>
    <section class="panel physics-panel" aria-labelledby="physics-title"><div class="physics-intro"><h2 id="physics-title">Dự đoán nhiễu & lỗi bằng PINN</h2><p>Liên kết dấu hiệu từ ảnh với mô hình vật lý và điều kiện hoạt động đã xác nhận.</p><span class="physics-label" id="physics-status">Chờ dữ liệu vật lý</span></div><div id="physics-result"><p class="physics-message">Phân tích ảnh là bước đầu. Dự đoán PINN cần topology, thông số linh kiện, nguồn/tải và một mô hình đã được kiểm chứng.</p><ul class="missing-inputs"><li>Topology được xác nhận</li><li>Thông số và nguồn/tải</li><li>Mô hình PINN phù hợp</li></ul></div></section>
    <footer class="app-footer"><p>Boardcheck · Ảnh thực tế, suy luận có bằng chứng</p><p id="result-provenance">Độ tin cậy của AI là đánh giá định tính, chưa được hiệu chuẩn.</p></footer>
  </main>`;

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const result = document.getElementById(id);
  if (!result) throw new Error(`Missing element: ${id}`);
  return result as T;
}
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));
}
function showNotice(message: string, type: 'info' | 'error'): void {
  const notice = element('notice');
  notice.className = `notice ${type}`;
  notice.textContent = message;
}
function clearNotice(): void { element('notice').className = 'notice'; element('notice').textContent = ''; }
function observations(): VisionObservations | null { return analysis?.vision.observations ?? null; }
function componentsForSide(): ComponentObservation[] { return observations()?.components.filter((component) => component.imageId === activeSide) ?? []; }
function componentName(component: ComponentObservation): string { return component.designator || component.marking || component.id; }

async function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Không đọc được ảnh. Hãy thử chọn lại tệp.'));
    reader.readAsDataURL(file);
  });
}
async function dimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error('Tệp ảnh không hợp lệ hoặc bị hỏng.'));
    image.src = url;
  });
}
async function upload(side: Side, file: File): Promise<void> {
  const revision = ++uploadRevisions[side];
  const maxBytes = serviceStatus?.limits.maxImageBytes ?? 5 * 1024 * 1024;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { showNotice('Hãy chọn ảnh PNG, JPEG hoặc WebP.', 'error'); return; }
  if (file.size > maxBytes) { showNotice(`Ảnh vượt giới hạn ${Math.round(maxBytes / 1024 / 1024)} MB mỗi tệp.`, 'error'); return; }
  if (!file.size) { showNotice('Tệp ảnh đang trống.', 'error'); return; }
  const url = URL.createObjectURL(file);
  try {
    const size = await dimensions(url);
    if (size.width < 32 || size.height < 32) throw new Error('Ảnh quá nhỏ. Hãy chụp rõ toàn bộ board.');
    const dataUrl = await readFile(file);
    if (revision !== uploadRevisions[side]) { URL.revokeObjectURL(url); return; }
    const old = photos.get(side);
    if (old) URL.revokeObjectURL(old.objectUrl);
    photos.set(side, { input: { id: side, side, dataUrl }, objectUrl: url, name: file.name, ...size, bytes: file.size });
    activeSide = side;
    analysis = null;
    selectedId = null;
    clearNotice();
    render();
  } catch (error) {
    URL.revokeObjectURL(url);
    showNotice(error instanceof Error ? error.message : 'Không đọc được ảnh.', 'error');
  }
}

function fitPhoto(): void {
  const photo = photos.get(activeSide);
  if (!photo) return;
  const stage = element('viewer-stage');
  const scale = Math.min((stage.clientWidth - 28) / photo.width, (stage.clientHeight - 28) / photo.height);
  const frame = element('image-frame');
  frame.style.width = `${Math.max(1, photo.width * scale)}px`;
  frame.style.height = `${Math.max(1, photo.height * scale)}px`;
}

function selectComponent(id: string): void {
  const component = observations()?.components.find((item) => item.id === id);
  if (!component) return;
  if (component.imageId === 'top' || component.imageId === 'bottom') activeSide = component.imageId;
  selectedId = id;
  renderViewer();
  renderResults();
  renderDetail();
}

function renderOverlays(): void {
  const overlay = element('overlays');
  overlay.replaceChildren();
  for (const component of componentsForSide()) {
    const box = document.createElement('button');
    box.type = 'button';
    box.className = 'component-box';
    box.style.cssText = `left:${component.bounds.x * 100}%;top:${component.bounds.y * 100}%;width:${component.bounds.width * 100}%;height:${component.bounds.height * 100}%`;
    box.setAttribute('aria-label', `Xem ${componentName(component)}, ${kindLabels[component.kind]}`);
    box.setAttribute('aria-pressed', String(component.id === selectedId));
    const label = document.createElement('span'); label.textContent = componentName(component); box.append(label);
    box.addEventListener('click', () => selectComponent(component.id));
    overlay.append(box);
  }
  for (const finding of observations()?.findings.filter((item) => item.imageId === activeSide) ?? []) {
    const box = document.createElement('div');
    box.className = 'finding-box';
    box.style.cssText = `left:${finding.bounds.x * 100}%;top:${finding.bounds.y * 100}%;width:${finding.bounds.width * 100}%;height:${finding.bounds.height * 100}%`;
    box.title = `${findingLabels[finding.category]}: ${finding.description}`;
    overlay.append(box);
  }
}

function renderRedraw(): void {
  const container = element('redraw-stage');
  const width = Math.max(element('viewer-stage').clientWidth, 320);
  const height = element('viewer-stage').clientHeight;
  const photo = photos.get(activeSide);
  if (!photo) { container.replaceChildren(); return; }
  const inset = 30;
  const scale = Math.min((width - inset * 2) / photo.width, (height - inset * 2) / photo.height);
  const boardWidth = photo.width * scale;
  const boardHeight = photo.height * scale;
  const left = (width - boardWidth) / 2;
  const top = (height - boardHeight) / 2;
  const components = componentsForSide();
  const positions = new Map(components.map((component) => [component.id, {
    x: left + (component.bounds.x + component.bounds.width / 2) * boardWidth,
    y: top + (component.bounds.y + component.bounds.height / 2) * boardHeight,
  }]));
  const connections = observations()?.connections.filter((connection) => positions.has(connection.fromComponentId) && positions.has(connection.toComponentId)) ?? [];
  container.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="group" aria-label="Board dựng lại từ vùng linh kiện, đường thẳng biểu diễn quan hệ nối, không phải tuyến đồng chính xác"><rect x="${left}" y="${top}" width="${boardWidth}" height="${boardHeight}" rx="10" fill="#e7f0e9" stroke="#abc5b7"/>${connections.map((connection) => {
    const from = positions.get(connection.fromComponentId)!; const to = positions.get(connection.toComponentId)!;
    return `<line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="${connection.status === 'observed' ? '#4b987c' : '#bd9651'}" stroke-width="2" ${connection.status === 'observed' ? '' : 'stroke-dasharray="5 4"'}/>`;
  }).join('')}${components.map((component) => {
    const position = positions.get(component.id)!;
    const w = Math.max(component.bounds.width * boardWidth, 8);
    const h = Math.max(component.bounds.height * boardHeight, 8);
    const selected = component.id === selectedId;
    return `<g class="draw-node" data-component-id="${escapeHtml(component.id)}" role="button" tabindex="0" aria-label="Xem ${escapeHtml(componentName(component))}" aria-pressed="${selected}"><rect x="${position.x - w / 2}" y="${position.y - h / 2}" width="${w}" height="${h}" rx="2" fill="${selected ? '#f6dda3' : '#fafcf9'}" stroke="${selected ? '#a57823' : '#6b9f87'}" stroke-width="${selected ? 2 : 1.5}"/>${w > 35 || selected ? `<text x="${position.x}" y="${position.y - h / 2 - 6}" fill="#315b47" font-size="14" text-anchor="middle">${escapeHtml(componentName(component))}</text>` : ''}</g>`;
  }).join('')}</svg>`;
  for (const node of container.querySelectorAll<SVGGElement>('[data-component-id]')) {
    node.addEventListener('click', () => selectComponent(node.dataset.componentId!));
    node.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectComponent(node.dataset.componentId!); } });
  }
}

async function renderScene(): Promise<void> {
  if (activeView !== 'three') return;
  const container = element('three-stage');
  if (!scene && !sceneFailed) {
    if (sceneLoading) return;
    sceneLoading = true;
    try {
      const { createBoardScene } = await import('./board-scene');
      if (disposed) return;
      scene = createBoardScene(container, selectComponent);
    }
    catch { sceneFailed = true; container.innerHTML = '<p class="scene-fallback">Trình duyệt chưa hỗ trợ WebGL. Bạn vẫn có thể xem ảnh, board dựng lại và toàn bộ bằng chứng.</p>'; }
    finally { sceneLoading = false; }
  }
  const photo = photos.get(activeSide);
  if (scene && photo) {
    const dataKey = `${analysis?.id}:${activeSide}`;
    if (sceneDataKey !== dataKey) {
      scene.setData(componentsForSide(), observations()?.connections ?? [], photo.width / photo.height);
      sceneDataKey = dataKey;
    }
    scene.select(selectedId);
  }
}

function renderViewer(): void {
  const photo = photos.get(activeSide);
  const hasResults = Boolean(analysis);
  const descriptions: Record<View, string> = {
    photo: hasResults ? 'Vùng linh kiện trên ảnh · chọn để xem chi tiết' : 'Ảnh gốc · chưa có kết quả phân tích',
    redraw: 'Quan hệ nối được dựng lại · không phải tuyến đồng chính xác',
    three: 'Hình học ước lượng từ ảnh · chưa phải CAD chính xác',
  };
  element('viewer-stage').dataset.view = activeView;
  element('viewer-stage').setAttribute('aria-labelledby', `tab-${activeView}`);
  for (const view of ['photo', 'redraw', 'three'] as View[]) {
    element(`tab-${view}`).setAttribute('aria-selected', String(view === activeView));
    element(`tab-${view}`).tabIndex = view === activeView ? 0 : -1;
  }
  for (const side of ['top', 'bottom'] as Side[]) {
    element<HTMLButtonElement>(`side-${side}`).disabled = !photos.has(side) || busy;
    element(`side-${side}`).setAttribute('aria-pressed', String(activeSide === side));
  }
  element('empty-stage').classList.toggle('hidden', Boolean(photo) && (activeView === 'photo' || hasResults));
  if (photo && activeView !== 'photo' && !hasResults) {
    element('empty-stage').innerHTML = `${icons.board}<h2>Phân tích ảnh để dựng lại board</h2><p>Vị trí linh kiện và quan hệ nối sẽ được thể hiện sau khi API trả về kết quả.</p>`;
  } else if (!photo) {
    element('empty-stage').innerHTML = `${icons.board}<h2>Board của bạn bắt đầu từ một bức ảnh</h2><p>Thêm ảnh để xem board và bắt đầu phân tích.</p>`;
  }
  element('image-frame').style.display = photo && activeView === 'photo' ? 'block' : 'none';
  element('redraw-stage').style.display = photo && hasResults && activeView === 'redraw' ? 'block' : 'none';
  element('three-stage').style.display = photo && hasResults && activeView === 'three' ? 'block' : 'none';
  if (photo) element<HTMLImageElement>('board-photo').src = photo.objectUrl;
  element('view-description').textContent = descriptions[activeView];
  fitPhoto(); renderOverlays(); renderRedraw(); void renderScene();
}

function renderDetail(): void {
  const component = observations()?.components.find((item) => item.id === selectedId);
  const detail = element('component-detail');
  if (!component) { detail.innerHTML = '<p class="empty-detail">Chọn linh kiện trên ảnh, board dựng lại hoặc danh sách để xem chức năng và bằng chứng.</p>'; return; }
  detail.innerHTML = `<div class="detail-heading"><div><p class="detail-title">${escapeHtml(componentName(component))}</p><p class="detail-kind">${kindLabels[component.kind]} · ${component.imageId === 'bottom' ? 'Mặt sau' : 'Mặt trước'}</p></div><span class="confidence ${component.confidence}">Tin cậy ${confidenceLabels[component.confidence].toLowerCase()}</span></div><div class="detail-fields"><div><p class="field-caption">KÝ HIỆU / MÃ ĐỌC ĐƯỢC</p><p class="field-value">${escapeHtml(component.marking || 'Chưa đọc được')}</p></div><div><p class="field-caption">GIÁ TRỊ TỪ ẢNH</p><p class="field-value">${escapeHtml(component.valueText || 'Chưa xác định')}</p></div></div><p class="evidence-note">${escapeHtml(component.evidence)}</p>${component.functionHypothesis ? `<div class="hypothesis"><p class="field-caption">VAI TRÒ SUY LUẬN · CẦN KIỂM CHỨNG</p><p>${escapeHtml(component.functionHypothesis)}</p></div>` : ''}${component.operationExplanation ? `<div class="hypothesis"><p class="field-caption">GIẢI THÍCH HOẠT ĐỘNG TỪ NGỮ CẢNH</p><p>${escapeHtml(component.operationExplanation)}</p></div>` : ''}`;
}

function renderResults(): void {
  const result = observations();
  element('component-count').textContent = result ? `${result.components.length} linh kiện` : 'Chưa phân tích';
  if (!result) {
    element('analysis-results').innerHTML = `<div class="empty-results">${icons.inspect}Kết quả AI sẽ được đối chiếu trực tiếp với vị trí trong ảnh.</div>`;
    return;
  }
  const names = new Map(result.components.map((component) => [component.id, componentName(component)]));
  element('analysis-results').innerHTML = `<p class="result-summary">${escapeHtml(result.summary)}</p><ul class="component-list" aria-label="Linh kiện nhận diện">${result.components.map((component) => `<li><button type="button" data-result-component="${escapeHtml(component.id)}" aria-pressed="${component.id === selectedId}"><span class="component-icon">${kindSymbols[component.kind]}</span><span class="component-item-copy"><span class="component-ref">${escapeHtml(componentName(component))}</span><span class="component-sub" style="display:block">${kindLabels[component.kind]}${component.valueText ? ` · ${escapeHtml(component.valueText)}` : ''}</span></span><span class="confidence-mark ${component.confidence}" title="Độ tin cậy ${confidenceLabels[component.confidence].toLowerCase()}"></span></button></li>`).join('') || '<li class="empty-results">Chưa nhận diện được linh kiện đủ rõ.</li>'}</ul><div class="result-columns"><section class="result-section"><h3>Kết nối có bằng chứng</h3>${result.connections.map((connection) => `<div class="connection-item">${escapeHtml(names.get(connection.fromComponentId) || connection.fromComponentId)} ↔ ${escapeHtml(names.get(connection.toComponentId) || connection.toComponentId)}<span class="inline-label ${connection.status !== 'observed' ? 'inferred' : ''}">${connectionLabels[connection.status]}</span><span class="item-evidence">${escapeHtml(connection.evidence)}</span></div>`).join('') || '<p class="connection-item">Chưa có đường nối đủ căn cứ để biểu diễn.</p>'}</section><section class="result-section"><h3>Dấu hiệu từ ảnh</h3>${result.findings.map((finding) => `<div class="finding-item"><span class="inline-label inferred" style="margin-left:0">${findingLabels[finding.category]}</span><p>${escapeHtml(finding.description)}</p><span class="item-evidence">${escapeHtml(finding.evidence)}</span></div>`).join('') || '<p class="finding-item">Không có dấu hiệu được mô hình ghi nhận. Điều này chưa xác nhận board hoạt động bình thường.</p>'}</section></div><section class="result-section"><h3>Phần còn chưa biết</h3>${result.unknowns.map((unknown) => `<p class="unknown-item">${escapeHtml(unknown)}</p>`).join('') || '<p class="unknown-item">Cần đối chiếu topology và thông số bằng tài liệu hoặc phép đo.</p>'}</section>`;
  for (const button of element('analysis-results').querySelectorAll<HTMLButtonElement>('[data-result-component]')) button.addEventListener('click', () => selectComponent(button.dataset.resultComponent!));
}

function renderPhysics(): void {
  const physics = analysis?.physics;
  if (!physics) {
    element('physics-status').textContent = 'Chờ dữ liệu vật lý';
    element('physics-result').innerHTML = '<p class="physics-message">Dự đoán PINN cần topology được xác nhận, thông số linh kiện, điều kiện nguồn/tải và một mô hình phù hợp. Dấu hiệu thị giác được trình bày riêng.</p><ul class="missing-inputs"><li>Topology được xác nhận</li><li>Thông số và nguồn/tải</li><li>Mô hình PINN phù hợp</li></ul>';
  } else if (physics.status === 'completed') {
    element('physics-status').textContent = `PINN · ${physics.model.id} ${physics.model.version}`;
    element('physics-result').innerHTML = physics.predictions.map((prediction) => `<div class="physics-prediction"><strong>${prediction.type === 'noise' ? 'Nhiễu' : 'Giả thuyết lỗi'}</strong><p>${escapeHtml(prediction.explanation)}</p><span class="item-evidence">${prediction.evidence.map(escapeHtml).join(' · ')}</span></div>`).join('') + physics.limitations.map((limit) => `<p class="unknown-item">${escapeHtml(limit)}</p>`).join('');
  } else {
    element('physics-status').textContent = physics.status === 'not_configured' ? 'Chưa kết nối mô hình PINN' : 'Cần thêm dữ liệu';
    const standardMessage = physics.status === 'not_configured'
      ? 'Chưa kết nối dịch vụ PINN. Kết quả nhận diện từ ảnh giúp chuẩn bị dữ liệu; dự đoán nhiễu hoặc lỗi cần mô hình vật lý và các điều kiện đã xác nhận.'
      : 'Dịch vụ PINN đã được cấu hình. Cần kiểm chứng phiên bản, phạm vi mô hình và các dữ liệu vật lý bên dưới trước khi chạy dự đoán.';
    const message = standardPhysicsMessages.has(physics.message) ? standardMessage : physics.message;
    const missingLabels = [...new Set(physics.missingInputs.map((input) => physicsInputLabels[input] || 'Dữ liệu bổ sung theo yêu cầu mô hình'))];
    element('physics-result').innerHTML = `<p class="physics-message">${escapeHtml(message)}</p><ul class="missing-inputs">${missingLabels.map((label) => `<li>${escapeHtml(label)}</li>`).join('')}</ul>`;
  }
}

function render(): void {
  element('photo-count').textContent = `${photos.size} / 2`;
  for (const side of ['top', 'bottom'] as Side[]) {
    const photo = photos.get(side);
    element(`upload-card-${side}`).classList.toggle('has-file', Boolean(photo));
    element<HTMLInputElement>(`file-${side}`).disabled = busy;
    element<HTMLButtonElement>(`remove-${side}`).disabled = busy;
    element(`remove-${side}`).classList.toggle('hidden', !photo);
    const thumb = element<HTMLImageElement>(`thumb-${side}`);
    if (photo) thumb.src = photo.objectUrl; else thumb.removeAttribute('src');
    element(`meta-${side}`).textContent = photo ? `${photo.width} × ${photo.height} · ${(photo.bytes / 1024 / 1024).toFixed(1)} MB` : 'PNG, JPG, WebP · tối đa 5 MB';
  }
  const button = element<HTMLButtonElement>('analyze');
  button.disabled = busy || !photos.size || serviceStatus?.vision.configured === false;
  button.innerHTML = busy ? '<span class="spinner" aria-hidden="true"></span><span>Đang phân tích…</span>' : `${icons.inspect}<span>Phân tích bằng AI</span>`;
  element('upload-guidance').textContent = serviceStatus?.vision.configured === false ? 'Cấu hình khóa API trên máy chủ để bật phân tích.' : photos.size ? 'Ảnh sẽ được gửi tới mô hình thị giác khi bạn phân tích.' : 'Thêm ít nhất một ảnh để bắt đầu.';
  element('busy-overlay').classList.toggle('visible', busy);
  element('viewer-stage').setAttribute('aria-busy', String(busy));
  renderViewer(); renderDetail(); renderResults(); renderPhysics();
}

async function analyze(): Promise<void> {
  if (busy || !photos.size) return;
  busy = true;
  pendingRequest = new AbortController();
  clearNotice(); render();
  try {
    const response = await fetch('/api/analyze', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ images: [...photos.values()].map((photo) => photo.input) }), signal: pendingRequest.signal,
    });
    const data = await response.json() as AnalysisResponse & { error?: { code?: string; message?: string } };
    if (!response.ok) throw new Error(data.error?.message || `Dịch vụ trả về lỗi ${response.status}.`);
    if (!data.vision?.observations || !Array.isArray(data.vision.observations.components) || !data.physics) throw new Error('Kết quả không đúng định dạng. Hãy kiểm tra cấu hình mô hình trên máy chủ.');
    analysis = data;
    selectedId = data.vision.observations.components[0]?.id ?? null;
    const first = data.vision.observations.components[0];
    if (first && (first.imageId === 'top' || first.imageId === 'bottom')) activeSide = first.imageId;
    element('result-provenance').textContent = `${data.vision.provider} / ${data.vision.model} · ${new Date(data.createdAt).toLocaleString('vi-VN')} · ${data.id}`;
    showNotice('Đã nhận kết quả từ ảnh. Các vai trò và đường nối suy luận cần được đối chiếu trước khi dùng cho dự đoán vật lý.', 'info');
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError')) showNotice(error instanceof Error ? error.message : 'Không kết nối được dịch vụ phân tích.', 'error');
  } finally { busy = false; pendingRequest = null; render(); }
}

async function loadStatus(): Promise<void> {
  try {
    const response = await fetch('/api/status');
    if (!response.ok) throw new Error('Dịch vụ chưa sẵn sàng');
    serviceStatus = await response.json() as ServiceStatus;
    const ready = serviceStatus.vision.configured;
    element('server-state').className = `server-state ${ready ? 'ready' : 'offline'}`;
    element('server-state').textContent = ready ? `Vision API · ${serviceStatus.vision.model || 'Sẵn sàng'}` : 'Vision API chưa cấu hình';
    if (!ready) showNotice('Chưa có khóa API thị giác trên máy chủ. Điền một trong các khóa Gemini, Groq, OpenRouter hoặc OpenAI trong .env rồi khởi động lại dịch vụ. Bạn vẫn có thể chọn và xem ảnh.', 'info');
  } catch {
    element('server-state').className = 'server-state offline';
    element('server-state').textContent = 'Chưa kết nối dịch vụ';
    showNotice('Chưa kết nối được API Boardcheck. Khởi động dự án bằng npm run dev rồi tải lại trang.', 'info');
  }
  render();
}

for (const side of ['top', 'bottom'] as Side[]) {
  element<HTMLInputElement>(`file-${side}`).addEventListener('change', (event) => {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (file) void upload(side, file);
    input.value = '';
  });
  element(`remove-${side}`).addEventListener('click', () => {
    ++uploadRevisions[side];
    const old = photos.get(side);
    if (old) URL.revokeObjectURL(old.objectUrl);
    photos.delete(side); analysis = null; selectedId = null;
    if (activeSide === side) activeSide = photos.has('top') ? 'top' : 'bottom';
    clearNotice(); render();
  });
  element(`side-${side}`).addEventListener('click', () => { activeSide = side; renderViewer(); });
  const card = element(`upload-card-${side}`);
  card.addEventListener('dragover', (event) => { event.preventDefault(); });
  card.addEventListener('drop', (event) => { event.preventDefault(); if (!busy && event.dataTransfer?.files[0]) void upload(side, event.dataTransfer.files[0]); });
}
const viewOrder: View[] = ['photo', 'redraw', 'three'];
for (const view of viewOrder) {
  element(`tab-${view}`).addEventListener('click', () => { activeView = view; renderViewer(); });
  element(`tab-${view}`).addEventListener('keydown', (event) => {
    const index = viewOrder.indexOf(view);
    let next: View | undefined;
    if (event.key === 'ArrowRight') next = viewOrder[(index + 1) % viewOrder.length];
    if (event.key === 'ArrowLeft') next = viewOrder[(index + viewOrder.length - 1) % viewOrder.length];
    if (event.key === 'Home') next = viewOrder[0];
    if (event.key === 'End') next = viewOrder[viewOrder.length - 1];
    if (next) { event.preventDefault(); activeView = next; renderViewer(); element(`tab-${next}`).focus(); }
  });
}
element('analyze').addEventListener('click', () => void analyze());
const viewerObserver = new ResizeObserver(() => { fitPhoto(); renderRedraw(); });
viewerObserver.observe(element('viewer-stage'));
window.addEventListener('pagehide', (event) => { if (event.persisted) return; disposed = true; pendingRequest?.abort(); scene?.dispose(); viewerObserver.disconnect(); for (const photo of photos.values()) URL.revokeObjectURL(photo.objectUrl); });
render();
void loadStatus();
