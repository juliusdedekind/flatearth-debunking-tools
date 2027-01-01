import { esc, fmt } from './display'
import type { RecordData } from './records'
import { baseline, rad } from './geometry'
import type { Settings } from './settings'
const pages = [24, 35, 50, 63, 75, 85, 96]
const pdf = (p: number) =>
  `<a href="https://walter.bislins.ch/blog/media/FECORE-experiment-description-Final-version.pdf#page=${p}" target="_blank" rel="noopener">FECORE p. ${p}</a>`
const film = (s: number) =>
  `<a href="https://www.youtube.com/watch?v=ZsnmX0XRNTk&t=${s}s" target="_blank" rel="noopener">Utah ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}</a>`
export const locator = (r: RecordData) =>
  r.id.startsWith('UT') ? film(r.id === 'UT-N' ? 526 : 365) : pdf(pages[+r.id.slice(1) - 1])
export const detail: Record<string, string> = {
  M1: `The return was handheld. ${pdf(28)} gives a 131.09° heading. Siófok to Balatonvilágos gives 48.856° true. Keep this direction even though the table labels the opposite setup. Use the corrected longitude from ${pdf(31)}. A bearing cannot recover pitch.`,
  M2: `The mounted blue light is separate from a green one at 13 m. ${pdf(39)} gives −6 °C / 58% and −5 °C / 60%. ${pdf(41)} uses −6 / 60 and 0 / 70.`,
  M3: `The narrative gives 1.20 m and ${pdf(61)} gives 1.10 m. The alternate height raises the straight shortfall by 0.10 m. The water chart on ${pdf(57)} names Markermeer Midden.`,
  M4: 'The team retargeted from T1. The elevation log and a surveyed profile of the reeds, channel and rock bank are missing. The model assumes unobstructed smooth water.',
  M5: `The narrative gives 1.60 m and ${pdf(83)} gives 0.85 m. The lower camera adds 0.75 m to the shortfall. Both straight connections remain blocked on the sphere. The Enkhuizen and Stavoren readings are geographically separated. Earlier haze prevented acquisition.`,
  M6: `Elevation varied during the search. On ${pdf(88)}, the 2 m display appears to show 10.9 °C against 11.6 °C in the caption. The two towns on ${pdf(91)} are Enkhuizen and Makkum. Dividing the 9.0 and 8.3 °C difference by 2 m would invent a vertical gradient. ${pdf(92)} claims at most 0.064 mm downward. A single interface cannot bound bending through 40 km of changing air.`,
  M7: `T4 was acquired again 21 h 01 min after M6, with different weather and intermittent photographs. ${pdf(101)} compares Enkhuizen with Makkum. No continuous angle or signal history is available.`,
  'UT-N': `Ben transmitted from Antelope Island. His WORD GX B08K48GXXM link identifies a candidate product only. South observers describe his light at ${film(526)}. His output, settings and exact flash times are unknown.`,
  'UT-S': `Robert's emitter remains unidentified. Ben describes flashes and initial misdirection at ${film(365)}. The bright spot and weaker image at ${film(497)} have no calibrated scale.`
}
export function sources(r: RecordData) {
  const f = r.source,
    ut = r.id.startsWith('UT')
  const pair = (label: string, value: string) => `<dt>${label}</dt><dd>${value || 'Unknown'}</dd>`
  const diagnostic = f.FECORE_index1
    ? 1000 *
      r.reported *
      Math.tan(
        Math.asin(
          (+f.FECORE_index1 / +f.FECORE_index2) * Math.sin(+f.single_interface_input_angle_deg * rad)
        ) -
          +f.single_interface_input_angle_deg * rad
      )
    : null
  return `<p>${locator(r)} · ${f.date_local} · ${f.run_time_local || 'Evening, exact time unknown'} · ${esc(f.local_time_basis)}</p>
 <div class="note">${detail[r.id]}</div>
 <dl>${pair('Reported source', esc(f.source_site) + ' · ' + r.a + ' m')}${pair('Reported camera', esc(f.observer_site) + ' · ' + r.b + ' m')}
 ${pair('Source coordinates', f.source_latitude_deg + ', ' + f.source_longitude_deg)}${pair('Receiver coordinates', f.observer_latitude_deg + ', ' + f.observer_longitude_deg)}
 ${pair('Coordinates', ut ? film(259) + ' / ' + film(266) : pdf([31, 31, 60, 71, 82, 93, 103][+r.id.slice(1) - 1]))}
 ${pair('Reported range', f.reported_distance + ' ' + f.reported_units)}${pair('Derived WGS84', fmt(r.D) + ' m · ' + fmt(r.bearing, 6) + '° true')}
 ${pair('Published heading', f.published_heading_deg ? f.published_heading_deg + '°' : '')}
 ${pair('Equipment', esc(f.emitter_record))}${pair('Measured divergence', '')}${pair('Recorded weather', esc(f.weather_note))}
 ${f.caption_water_level_C ? pair('Air near water / at 2 m', f.caption_water_level_C + ' °C, ' + f.caption_water_level_RH_pct + '% / ' + f.caption_2m_C + ' °C, ' + f.caption_2m_RH_pct + '% · ' + pdf(+f.weather_evidence_page)) : ''}
 ${f.chart_local_hour ? pair('Chart • sea-level pressure', f.chart_local_hour + ' · ' + f.chart_sea_level_pressure_hPa + ' hPa · ' + pdf(({ M3: 56, M4: 69, M5: 80, M6: 91, M7: 101 } as Record<string, number>)[r.id])) : ''}
 ${ut ? pair('Location photo', f.utah_south_location_photo_utc + ' is a south phone fix. The 339° screen value has no documented alignment to a beam. Both heights are approximately 5 ft.') : pair('Signed correction', f.FECORE_p112_refraction_mm + ' mm · ' + pdf(112))}
 </dl>
 ${
   ut
     ? `<p>One evening, two emitters. Reversing a ray in the same stationary air is a model test. The reports lack synchronized angular readings. See ${film(614)}.</p>`
     : `<p>${pdf(114)} lists 445 nm and 1–2 W for blue. The 0.08 mrad entry belongs to green. No measured blue divergence, calibrated pointing history or vertical profile along the route was recovered.</p>
 <details><summary>Audit FECORE's correction</summary>
 ${diagnostic === null ? 'No numerical index pair accompanies the zero correction.' : `<p>${pdf(+f.FECORE_index_page)} uses ${f.input_1_C} °C / ${f.input_1_RH_pct}% and ${f.input_2_C} °C / ${f.input_2_RH_pct}%. Indices ${f.FECORE_index1} and ${f.FECORE_index2}, incidence ${f.single_interface_input_angle_deg}°. With θ converted to radians, 1000 D tan(asin(n₁ sin θ / n₂) − θ) gives <b>${fmt(diagnostic, 9)} mm</b> at the reported distance. The ratio to the printed correction is consistent with a degrees/radians mix-up. This checks arithmetic at one interface only.</p>`}
 <p>Reported millimetres on ${pdf(112)} · sphere ${f.FECORE_p112_sphere_mm}, WGS84 ${f.FECORE_p112_wgs84_mm}, MSL ${f.FECORE_p112_msl_mm}, refraction ${f.FECORE_p112_refraction_mm}, expected ${f.FECORE_p112_expected_mm}. Geoid difference ${f.FECORE_p112_geoid_difference_mm} is separate.</p></details>`
 }
 <p>Offline source notes from the field records and evidence review. External links require a connection.</p>`
}
export function method(r: RecordData, s: Settings, D: number, step: number) {
  const ut = r.id.startsWith('UT'),
    g = baseline({ a: s.a, b: s.b, D })
  const questions = [
    [
      'Path',
      'Does a sighting establish a straight line?',
      `A direct path can bend. With straight light the sphere's midpoint ${g.mid >= 0 ? 'obstruction' : 'clearance'} is ${fmt(Math.abs(g.mid))} m. Compare an illustrative arc with the same endpoints. A measured air field along the route would constrain possible paths.`,
      'try'
    ],
    [
      'Aim',
      'Does finding the light establish level aim?',
      `At this range, 0.01° changes the projected height on a plane by ${fmt(D * Math.tan(0.01 * rad), 2)} m. A timestamped, calibrated launch log would establish pitch. ${ut ? film(614) : pdf(13)} describes targeting.`,
      'level'
    ],
    [
      'Air',
      'Do local readings bound all bending?',
      `An index difference between shores cannot supply a vertical gradient. Compare assumed layers at fixed measured anchors. We need concurrent air temperature, humidity and pressure at multiple heights and distances.`,
      'air'
    ],
    [
      'Beam',
      'Was the camera at the beam center?',
      'Light away from the axis may enter the lens. Beam spread cannot carry a straight ray through opaque water. A scaled beam profile and calibrated camera could locate the center.',
      'optics'
    ],
    [
      'Reversal',
      'Can a bent ray return along its path?',
      'Yes, in the same stationary isotropic air. Inspect the reverse residual for a numerically solved path. Separate sightings give no synchronized arrival angles.',
      'compare'
    ]
  ][step]
  return `<h2>What does the sighting establish?</h2><p>${ut ? `The presenter asks about missing curvature at ${film(285)} and discusses bending at ${film(702)}.` : `FECORE reports no detectable convexity on the two lakes and challenges WGS84 (${pdf(106)}, ${pdf(107)}).`} The report of light at the receiver stays fixed. The lab compares two idealized water surfaces.</p>
 <div class="row">${['Path', 'Aim', 'Air', 'Beam', 'Reversal'].map((q, i) => `<button data-step="${i}" aria-pressed="${i === step}">${q}</button>`).join('')}</div>
 <div class="note"><b>${questions[1]}</b><p>${questions[2]}</p><button data-act="${questions[3]}">${['Try a bent path', 'Launch level', 'Inspect air', 'Inspect beam', 'View paths'][step]}</button></div>
 <h3>${r.id} · Field record</h3>${sources(r)}
 <h3>What would make a stronger test?</h3><p>Survey optical heights above the water and synchronize pointing, arrival angles and atmospheric measurements. Compare the same observable over independently supported ranges. If both fit, the observation cannot distinguish the models. If neither fits, flag the mismatch. If only one fits, identify the conflicting assumptions. Here the bounds are incomplete. A fitted example cannot settle the historical question.</p>
 <p>The 2016 boat trial is a separate event with disputed file pairings. Incomplete records of unsuccessful searches prevent estimating a detection rate from these nine reports.</p>`
}
