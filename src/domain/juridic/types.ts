/** `lansare`: the regulation of a new organiser read by Lansare într-o zi; its contradictions are shown there, not in Juridic. */
export type Dataset = 'real' | 'inventat' | 'lansare'

export interface Document {
  id: string
  name: string
  text: string
  dataset: Dataset
  uploaded_at: string
}

export interface CandidateRule {
  key: string
  statement: string
  value: string
  valid_from: string | null
  valid_to: string | null
  source_sentence: string
}

export interface Extractor {
  extract(text: string, docName: string): Promise<CandidateRule[]>
}
