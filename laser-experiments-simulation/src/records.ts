export interface RecordData {
  id: string
  from: string
  to: string
  D: number
  bearing: number
  reported: number
  a: number
  b: number
  points: [number, number][]
  source: Record<string, string>
}
declare const ARCHIVE: { version: string; records: RecordData[] }
export const { version, records } = ARCHIVE
