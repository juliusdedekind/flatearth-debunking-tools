import { bounds, type Numeric, type Settings, validate, models } from './settings'
import { atmosphere, inversion, standard, type Profile } from './air'
import type { RecordData } from './records'
import { $, input, fmt, esc } from './display'

export function numeric(key: Numeric, label: string, v: number, slider = false, optional = false) {
  const [min, max, step] = bounds[key]
  return `<label for="f-${key}"><span>${label}</span>${slider ? `<input type="range" aria-label="${label} slider" min="${min}" max="${max}" step="${step}" value="${v}" data-slide="${key}">` : ''}<input aria-label="${label}" id="f-${key}" data-key="${key}" min="${min}" max="${max}" type="number" value="${v || !optional ? v : ''}" step="any" ${optional ? 'placeholder="Unknown"' : 'required'}></label>`
}
function airForm(side: 'left' | 'right', p: Profile) {
  return `<h3>${side === 'left' ? 'Source' : 'Receiver'} shore</h3>
 <label>Local pressure (Pa)<input id="${side}P" required type="number" step="any" value="${p.pressure}"></label>
 <label>Pressure height (m)<input id="${side}At" required type="number" step="any" value="${p.at}"></label>
 <label>One row per level • height (m), air temperature (°C), relative humidity (%)<textarea required id="${side}Layers" rows="5">${p.layers.map((a) => a.join(', ')).join('\n')}</textarea></label>`
}
function readProfile(side: string): Profile {
  const rows = input(side + 'Layers')
    .value.trim()
    .split('\n')
    .map((line) => line.split(',').map((s) => (s.trim() ? Number(s) : NaN)))
  return {
    pressure: input(side + 'P').valueAsNumber,
    at: input(side + 'At').valueAsNumber,
    layers: rows as Profile['layers']
  }
}
export function openEditor(r: RecordData, s: Settings, focus: string, apply: (next: Settings) => void) {
  const num = (key: Numeric, label: string, slider = false, optional = false) =>
    numeric(key, label, s[key], slider, optional)
  const alt = Number(r.source.observer_height_summary_m)
  $('fields').innerHTML = `
 <p>${r.id} · Edits affect the model only. The field report stays fixed.</p>
 <details id="rig"><summary>Distance &amp; instrument heights</summary>
 <label>Surface distance<select id="f-distance"><option value="geo">WGS84 · ${fmt(r.D)} m</option><option value="reported" ${s.reported ? 'selected' : ''}>Reported · ${r.source.reported_distance} ${r.source.reported_units}</option></select></label>
 ${num('a', 'Laser above water (m)', true)}${num('b', 'Camera above water (m)', true)}
 <div class="row"><button type="button" data-h="${r.b}">Narrative · ${r.b} m</button>${alt && alt !== r.b ? `<button type="button" data-h="${alt}">Summary · ${alt} m</button>` : ''}</div>
 </details>
 <details id="light"><summary>Ray model &amp; launch</summary>
 <label>Selected model<select id="f-model">${Object.entries(models)
   .map(([k, v]) => `<option value="${k}" ${s.model === k ? 'selected' : ''}>${v}</option>`)
   .join('')}</select></label>
 ${num('k', 'Illustrative k (positive down)', true)}
 <label>Test a fixed aim<input type="checkbox" id="f-fixed" ${s.fixed ? 'checked' : ''}></label>
 ${num('pitch', 'Assumed elevation (°)', true)}${num('yaw', 'Azimuth offset right (°)', true)}
 <p>Elevation is positive above local level. The connecting path solves for its own aim. Fixed mode uses the same aim across all models.</p></details>
 <details id="air"><summary>Air profiles &amp; wavelength</summary>
 <p>Assumed profiles only. Begin at 0 m. Enter 2–24 levels in ascending order, each ≥0.01 m apart. Stop at the profile ceiling. Pressure is local at the specified height.</p>
 ${num('wavelength', 'Vacuum wavelength (nm)', false, true)}${num('co2', 'CO₂ (ppm)')}
 <div class="row"><button type="button" id="standard">Standard dry air</button><button type="button" id="inversion">Example inversion</button></div>
 <p id="presetNote">Select Ciddor air or Bislin reference in Ray model to trace these profiles.</p>
 ${airForm('left', s.left)}
 <label>Blend two shores at equal height<input type="checkbox" id="f-two" ${s.two ? 'checked' : ''}></label>
 <div id="other">${airForm('right', s.right)}</div>
 </details>
 <details id="optics"><summary>Beam &amp; camera</summary>
 <p>Sampling uses fixed aim. Divergence is full angular width, edge to edge. Missing widths are unknown for all nine runs. Enter assumptions or choose the example below.</p>
 <label>Sample a beam<input id="f-beam" type="checkbox" ${s.beam ? 'checked' : ''}></label>
 <button type="button" id="exampleBeam">Use illustrative optics</button>
 ${num('diameter', 'Emitter aperture (mm)', false, true)}${num('horizontal', 'Horizontal divergence (mrad)', false, true)}${num('vertical', 'Vertical divergence (mrad)', false, true)}
 ${num('lens', 'Camera aperture (mm)', false, true)}${num('fov', 'Full field of view (°)', false, true)}${num('look', 'Camera elevation (°)')}
 <p>Camera faces back along the route. Set wavelength under Air profiles. Blank field of view disables the angular check.</p></details>
 <details id="limits"><summary>Air path search</summary>
 ${num('low', 'Minimum elevation (°)')}${num('high', 'Maximum elevation (°)')}${num('count', 'Initial intervals')}
 <p>We refine with twice as many intervals. Search covers the source to camera plane. The result applies to the displayed range and sampling only.</p></details>`
  const fields = $('fields')
  $(focus).setAttribute('open', '')
  const dialog = $<HTMLDialogElement>('editor')
  dialog.showModal()
  dialog.scrollTop = 0
  $('fieldError').textContent = ''
  const set = (key: string, v: number) => {
    input('f-' + key).value = String(v)
    const slide = fields.querySelector<HTMLInputElement>('[data-slide="' + key + '"]')
    if (slide) slide.value = String(v)
  }
  fields.oninput = (e) => {
    const el = e.target as HTMLInputElement
    if (el.dataset.slide) input('f-' + el.dataset.slide).value = el.value
    if (el.dataset.key && el.value !== '') {
      const slide = fields.querySelector<HTMLInputElement>('[data-slide="' + el.dataset.key + '"]')
      if (slide) slide.value = el.value
    }
    if (el.id === 'f-two') $('other').hidden = !el.checked
    if (el.id === 'f-beam' && el.checked) input('f-fixed').checked = true
    if (el.id === 'f-fixed' && !el.checked) input('f-beam').checked = false
  }
  $('other').hidden = !s.two
  fields
    .querySelectorAll<HTMLButtonElement>('[data-h]')
    .forEach((btn) => (btn.onclick = () => set('b', Number(btn.dataset.h))))
  $('standard').onclick = $('inversion').onclick = (e) => {
    const inverse = (e.currentTarget as HTMLElement).id === 'inversion'
    const p = inverse ? inversion() : standard()
    input('leftLayers').value = p.layers.map((a) => a.join(', ')).join('\n')
    input('leftP').value = '101325'
    input('leftAt').value = '0'
    input('f-two').checked = false
    $('other').hidden = true
    input('f-model').value = 'physical'
    $('presetNote').textContent =
      'Ciddor air selected. This illustrative column applies along the whole route.'
  }
  $('exampleBeam').onclick = () => {
    for (const [key, v] of Object.entries({
      horizontal: 0.3,
      vertical: 0.2,
      lens: 50,
      diameter: 5,
      look: 0,
      fov: 2
    }))
      set(key, v)
    if (!input('f-wavelength').value) set('wavelength', 445)
    input('f-beam').checked = input('f-fixed').checked = true
  }
  $<HTMLFormElement>('config').onsubmit = (e) => {
    e.preventDefault()
    try {
      const next = structuredClone(s)
      fields
        .querySelectorAll<HTMLInputElement>('[data-key]')
        .forEach((el) => (next[el.dataset.key as Numeric] = Number(el.value)))
      next.model = input('f-model').value as Settings['model']
      next.reported = input('f-distance').value === 'reported'
      for (const k of ['fixed', 'beam', 'two'] as const) next[k] = input('f-' + k).checked
      next.left = readProfile('left')
      next.right = readProfile('right')
      validate(next, r)
      if (next.model !== 'arc')
        atmosphere({ ...next, wavelength: next.wavelength || 633 }, next.reported ? r.reported : r.D, 2)
      dialog.close()
      apply(next)
    } catch (e) {
      const msg = (e as Error).message
      $('fieldError').textContent = msg + ' Previous results remain displayed.'
      if (/Source|Receiver|pressure|profile|wavelength/i.test(msg)) {
        $('air').setAttribute('open', '')
        const key = msg.startsWith('Receiver') ? 'right' : 'left'
        input(
          msg.includes('wavelength') ? 'f-wavelength' : key + (msg.includes('pressure') ? 'P' : 'Layers')
        ).focus()
      }
    }
  }
}
