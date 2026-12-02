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
  resistor: 'Resistor', capacitor: 'Capacitor', inductor: 'Inductor', diode: 'Diode', transistor: 'Transistor',
  ic: 'IC', connector: 'Connector', testpoint: 'Test point', unknown: 'Unknown',
};
const kindSymbols: Record<ComponentObservation['kind'], string> = {
  resistor: 'R', capacitor: 'C', inductor: 'L', diode: 'D', transistor: 'Q', ic: 'IC', connector: 'J', testpoint: 'TP', unknown: '?',
};
const confidenceLabels = { low: 'Low', medium: 'Medium', high: 'High' };
const connectionLabels = { observed: 'Observed in photo', inferred: 'Inferred', unknown: 'Unknown' };
const findingLabels = { discoloration: 'Discoloration', corrosion: 'Corrosion', solder_issue: 'Suspect solder joint', uncertain: 'Needs inspection' };
const physicsInputLabels: Record<string, string> = {
  supported_circuit_family: 'Supported circuit family',
  verified_topology_with_evidence: 'Verified connection topology',
  component_parameters_with_evidence: 'Component parameters with evidence',
  supply_voltage: 'Supply voltage',
  load_condition: 'Load condition',
  positive_switching_frequency: 'Switching frequency',
  configured_pinn_model: 'Configured PINN model',
  configured_pinn_service: 'PINN service connection',
  model_support_for_circuit_family: 'Model support for the circuit family',
  verified_pinn_model_metadata_and_domain: 'Verified model version and domain',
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
    <div class="server-state" id="server-state" role="status">Checking the service</div>
  </header>
  <main class="page">
    <div class="intro">
      <div class="intro-copy"><p class="eyebrow">PCB analysis workbench</p><h1>Analyze circuit boards from photos</h1><p>Identify components, inspect connections, and see explanations in context. Each inference includes its evidence and uncertainties.</p></div>
      <p class="privacy-note">Photos are sent to the API only when you start an analysis. The API key stays on the server.</p>
    </div>
    <div id="notice" class="notice" role="status" aria-live="polite"></div>
    <div class="workspace">
      <aside>
        <section class="panel"><div class="panel-top"><h2>Board photos</h2><span class="section-count" id="photo-count">0 / 2</span></div>
          <div class="upload-body">
            ${(['top', 'bottom'] as Side[]).map((side) => `<div class="upload-entry"><label class="upload-card" id="upload-card-${side}"><input data-testid="upload-${side}" id="file-${side}" type="file" accept="image/png,image/jpeg,image/webp" aria-label="${side === 'top' ? 'Select a front photo' : 'Select a back photo'}"/><img class="upload-thumb" id="thumb-${side}" alt="Selected board photo (${side === 'top' ? 'front' : 'back'})"/><span class="upload-placeholder">${icons.upload}<span class="upload-title">${side === 'top' ? 'Front' : 'Back'}</span><span class="upload-helper">${side === 'top' ? 'Select or drag a photo' : 'Add if available'}</span></span></label><div class="upload-file-meta"><span id="meta-${side}">PNG, JPG, WebP · up to 5 MB</span><button class="text-button hidden" id="remove-${side}" type="button">Remove photo</button></div></div>`).join('')}
            <button class="primary-button" id="analyze" data-testid="analyze-button" type="button" disabled>${icons.inspect}<span>Analyze with AI</span></button>
            <p class="upload-guidance" id="upload-guidance">Add at least one photo to get started.</p>
          </div>
        </section>
        <div class="capture-tips"><h3>Clear photos improve analysis</h3><ul><li>Shoot straight on with good lighting and no glare.</li><li>Keep the IC markings and board identifiers legible.</li><li>A back photo helps verify connections.</li></ul></div>
      </aside>
      <section class="panel viewer-panel" aria-label="Explore the board">
        <div class="viewer-toolbar"><div class="view-tabs" role="tablist" aria-label="Board view"><button type="button" role="tab" id="tab-photo" aria-selected="true" aria-controls="viewer-stage">Original photo</button><button type="button" role="tab" id="tab-redraw" aria-selected="false" aria-controls="viewer-stage">Reconstructed board</button><button type="button" role="tab" id="tab-three" aria-selected="false" aria-controls="viewer-stage">3D</button></div><div class="side-switch" aria-label="Board side"><button type="button" id="side-top" aria-pressed="true" disabled>Front</button><button type="button" id="side-bottom" aria-pressed="false" disabled>Back</button></div></div>
        <div class="viewer-stage" id="viewer-stage" data-view="photo" role="tabpanel" aria-labelledby="tab-photo">
          <div class="empty-stage" id="empty-stage">${icons.board}<h2>Start with a photo of your board</h2><p>Add a photo on the left to view the board. AI analysis will highlight components and areas that need inspection.</p></div>
          <div class="image-frame" id="image-frame"><img class="board-photo" id="board-photo" alt="Board photo being analyzed"/><div class="overlays" id="overlays"></div></div>
          <div class="redraw-stage" id="redraw-stage"></div><div class="three-stage" id="three-stage"></div>
          <div class="busy-overlay" id="busy-overlay"><span class="spinner" aria-hidden="true"></span><span>Inspecting components and visible traces…</span></div>
        </div>
        <div class="viewer-footer"><span id="view-description">Select a component to view the evidence</span><div class="legend"><span><i></i>Observed</span><span><i class="inferred"></i>Inferred / unknown</span></div></div>
        <div class="viewer-detail" id="component-detail"><p class="empty-detail">Component functions and operating explanations will appear here after analysis.</p></div>
      </section>
      <aside class="panel observations" aria-label="Analysis results"><div class="panel-top"><h2>Components & evidence</h2><span class="section-count" id="component-count">Not analyzed</span></div><div id="analysis-results"><div class="empty-results">${icons.inspect}AI results are linked to locations in the photo.</div></div></aside>
    </div>
    <section class="panel physics-panel" aria-labelledby="physics-title"><div class="physics-intro"><h2 id="physics-title">PINN noise & fault predictions</h2><p>Link visual findings to a physics model and verified operating conditions.</p><span class="physics-label" id="physics-status">Awaiting physical data</span></div><div id="physics-result"><p class="physics-message">Photo analysis is the first step. PINN predictions require topology, component parameters, supply and load conditions, and a verified model.</p><ul class="missing-inputs"><li>Verified topology</li><li>Parameters, supply, and load</li><li>Suitable PINN model</li></ul></div></section>
    <footer class="app-footer"><p>Boardcheck · Real photos, evidence-backed inferences</p><p id="result-provenance">AI confidence is a qualitative estimate and has not been calibrated.</p></footer>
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
    reader.onerror = () => reject(new Error('Could not read the photo. Try choosing the file again.'));
    reader.readAsDataURL(file);
  });
}
async function dimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error('The image file is invalid or damaged.'));
    image.src = url;
  });
}
async function upload(side: Side, file: File): Promise<void> {
  const revision = ++uploadRevisions[side];
  const maxBytes = serviceStatus?.limits.maxImageBytes ?? 5 * 1024 * 1024;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { showNotice('Choose a PNG, JPEG, or WebP image.', 'error'); return; }
  if (file.size > maxBytes) { showNotice(`The image exceeds the ${Math.round(maxBytes / 1024 / 1024)} MB file limit.`, 'error'); return; }
  if (!file.size) { showNotice('The image file is empty.', 'error'); return; }
  const url = URL.createObjectURL(file);
  try {
    const size = await dimensions(url);
    if (size.width < 32 || size.height < 32) throw new Error('The image is too small. Take a clear photo of the whole board.');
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
    showNotice(error instanceof Error ? error.message : 'Could not read the photo.', 'error');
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
  container.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="group" aria-label="Board reconstructed from component regions. Straight lines show connections, not exact copper traces."><rect x="${left}" y="${top}" width="${boardWidth}" height="${boardHeight}" rx="10" fill="#e7f0e9" stroke="#abc5b7"/>${connections.map((connection) => {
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
    catch { sceneFailed = true; container.innerHTML = '<p class="scene-fallback">Your browser does not support WebGL. You can still see the photo, the reconstructed board, and all the evidence.</p>'; }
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
    photo: hasResults ? 'Component regions in the photo · select for details' : 'Original photo · no analysis results yet',
    redraw: 'Reconstructed connections · not exact copper traces',
    three: 'Geometry estimated from the photo · not an exact CAD model',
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
    element('empty-stage').innerHTML = `${icons.board}<h2>Analyze the photo to reconstruct the board</h2><p>Component locations and connections appear when the API returns results.</p>`;
  } else if (!photo) {
    element('empty-stage').innerHTML = `${icons.board}<h2>Start with a photo of your board</h2><p>Add a photo to view and analyze the board.</p>`;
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
  if (!component) { detail.innerHTML = '<p class="empty-detail">Select a component on the photo, the reconstructed board, or the list to see its function and evidence.</p>'; return; }
  detail.innerHTML = `<div class="detail-heading"><div><p class="detail-title">${escapeHtml(componentName(component))}</p><p class="detail-kind">${kindLabels[component.kind]} · ${component.imageId === 'bottom' ? 'Back' : 'Front'}</p></div><span class="confidence ${component.confidence}">Confidence: ${confidenceLabels[component.confidence].toLowerCase()}</span></div><div class="detail-fields"><div><p class="field-caption">LEGIBLE DESIGNATOR / MARKING</p><p class="field-value">${escapeHtml(component.marking || 'Not legible')}</p></div><div><p class="field-caption">VALUE FROM PHOTO</p><p class="field-value">${escapeHtml(component.valueText || 'Unknown')}</p></div></div><p class="evidence-note">${escapeHtml(component.evidence)}</p>${component.functionHypothesis ? `<div class="hypothesis"><p class="field-caption">INFERRED ROLE · VERIFY</p><p>${escapeHtml(component.functionHypothesis)}</p></div>` : ''}${component.operationExplanation ? `<div class="hypothesis"><p class="field-caption">OPERATION EXPLAINED FROM CONTEXT</p><p>${escapeHtml(component.operationExplanation)}</p></div>` : ''}`;
}

function renderResults(): void {
  const result = observations();
  element('component-count').textContent = result ? `${result.components.length} components` : 'Not analyzed';
  if (!result) {
    element('analysis-results').innerHTML = `<div class="empty-results">${icons.inspect}AI results are linked to locations in the photo.</div>`;
    return;
  }
  const names = new Map(result.components.map((component) => [component.id, componentName(component)]));
  element('analysis-results').innerHTML = `<p class="result-summary">${escapeHtml(result.summary)}</p><ul class="component-list" aria-label="Identified components">${result.components.map((component) => `<li><button type="button" data-result-component="${escapeHtml(component.id)}" aria-pressed="${component.id === selectedId}"><span class="component-icon">${kindSymbols[component.kind]}</span><span class="component-item-copy"><span class="component-ref">${escapeHtml(componentName(component))}</span><span class="component-sub" style="display:block">${kindLabels[component.kind]}${component.valueText ? ` · ${escapeHtml(component.valueText)}` : ''}</span></span><span class="confidence-mark ${component.confidence}" title="Confidence: ${confidenceLabels[component.confidence].toLowerCase()}"></span></button></li>`).join('') || '<li class="empty-results">No components could be identified clearly.</li>'}</ul><div class="result-columns"><section class="result-section"><h3>Connections with evidence</h3>${result.connections.map((connection) => `<div class="connection-item">${escapeHtml(names.get(connection.fromComponentId) || connection.fromComponentId)} ↔ ${escapeHtml(names.get(connection.toComponentId) || connection.toComponentId)}<span class="inline-label ${connection.status !== 'observed' ? 'inferred' : ''}">${connectionLabels[connection.status]}</span><span class="item-evidence">${escapeHtml(connection.evidence)}</span></div>`).join('') || '<p class="connection-item">No connections have enough evidence to display.</p>'}</section><section class="result-section"><h3>Visual findings</h3>${result.findings.map((finding) => `<div class="finding-item"><span class="inline-label inferred" style="margin-left:0">${findingLabels[finding.category]}</span><p>${escapeHtml(finding.description)}</p><span class="item-evidence">${escapeHtml(finding.evidence)}</span></div>`).join('') || '<p class="finding-item">The model found no visible signs. This does not establish that the board works normally.</p>'}</section></div><section class="result-section"><h3>Remaining unknowns</h3>${result.unknowns.map((unknown) => `<p class="unknown-item">${escapeHtml(unknown)}</p>`).join('') || '<p class="unknown-item">Verify topology and parameters against documentation or measurements.</p>'}</section>`;
  for (const button of element('analysis-results').querySelectorAll<HTMLButtonElement>('[data-result-component]')) button.addEventListener('click', () => selectComponent(button.dataset.resultComponent!));
}

function renderPhysics(): void {
  const physics = analysis?.physics;
  if (!physics) {
    element('physics-status').textContent = 'Awaiting physical data';
    element('physics-result').innerHTML = '<p class="physics-message">PINN predictions require verified topology, component parameters, supply and load conditions, and a suitable model. Visual findings are shown separately.</p><ul class="missing-inputs"><li>Verified topology</li><li>Parameters, supply, and load</li><li>Suitable PINN model</li></ul>';
  } else if (physics.status === 'completed') {
    element('physics-status').textContent = `PINN · ${physics.model.id} ${physics.model.version}`;
    element('physics-result').innerHTML = physics.predictions.map((prediction) => `<div class="physics-prediction"><strong>${prediction.type === 'noise' ? 'Noise' : 'Fault hypothesis'}</strong><p>${escapeHtml(prediction.explanation)}</p><span class="item-evidence">${prediction.evidence.map(escapeHtml).join(' · ')}</span></div>`).join('') + physics.limitations.map((limit) => `<p class="unknown-item">${escapeHtml(limit)}</p>`).join('');
  } else {
    element('physics-status').textContent = physics.status === 'not_configured' ? 'No PINN model connected' : 'More data needed';
    const standardMessage = physics.status === 'not_configured'
      ? 'The PINN service is not connected. Visual observations help prepare inputs; noise or fault predictions require a physics model and verified conditions.'
      : 'The PINN service is configured. Verify the model version, domain, and physical inputs below before running predictions.';
    const message = standardPhysicsMessages.has(physics.message) ? standardMessage : physics.message;
    const missingLabels = [...new Set(physics.missingInputs.map((input) => physicsInputLabels[input] || 'Additional data required by the model'))];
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
    element(`meta-${side}`).textContent = photo ? `${photo.width} × ${photo.height} · ${(photo.bytes / 1024 / 1024).toFixed(1)} MB` : 'PNG, JPG, WebP · up to 5 MB';
  }
  const button = element<HTMLButtonElement>('analyze');
  button.disabled = busy || !photos.size || serviceStatus?.vision.configured === false;
  button.innerHTML = busy ? '<span class="spinner" aria-hidden="true"></span><span>Analyzing…</span>' : `${icons.inspect}<span>Analyze with AI</span>`;
  element('upload-guidance').textContent = serviceStatus?.vision.configured === false ? 'Configure an API key on the server to enable analysis.' : photos.size ? 'Photos are sent to the vision model when you start an analysis.' : 'Add at least one photo to get started.';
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
    if (!response.ok) throw new Error(data.error?.message || `The service returned error ${response.status}.`);
    if (!data.vision?.observations || !Array.isArray(data.vision.observations.components) || !data.physics) throw new Error('The result has an invalid format. Check the model configuration on the server.');
    analysis = data;
    selectedId = data.vision.observations.components[0]?.id ?? null;
    const first = data.vision.observations.components[0];
    if (first && (first.imageId === 'top' || first.imageId === 'bottom')) activeSide = first.imageId;
    element('result-provenance').textContent = `${data.vision.provider} / ${data.vision.model} · ${new Date(data.createdAt).toLocaleString('vi-VN')} · ${data.id}`;
    showNotice('Photo analysis is ready. Verify inferred roles and connections before using them for physics predictions.', 'info');
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError')) showNotice(error instanceof Error ? error.message : 'Could not reach the analysis service.', 'error');
  } finally { busy = false; pendingRequest = null; render(); }
}

async function loadStatus(): Promise<void> {
  try {
    const response = await fetch('/api/status');
    if (!response.ok) throw new Error('The service is not ready');
    serviceStatus = await response.json() as ServiceStatus;
    const ready = serviceStatus.vision.configured;
    element('server-state').className = `server-state ${ready ? 'ready' : 'offline'}`;
    element('server-state').textContent = ready ? `Vision API · ${serviceStatus.vision.model || 'Ready'}` : 'Vision API not configured';
    if (!ready) showNotice('No vision API key is set on the server. Add a Gemini, Groq, OpenRouter, or OpenAI key in .env, then restart the service. You can still select and view photos.', 'info');
  } catch {
    element('server-state').className = 'server-state offline';
    element('server-state').textContent = 'Service not connected';
    showNotice('Could not reach the Boardcheck API. Start the project with npm run dev, then reload the page.', 'info');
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
