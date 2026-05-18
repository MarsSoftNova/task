export const MAX_FORMS = 30

export type StringFieldId = `row${number}`

type FieldMeta = {
  label: string
  placeholder: string
  hint: string
  validate: (value: string) => true | string
}

const needsContent: FieldMeta['validate'] = (value) =>
  value.trim().length > 0 || 'Enter at least one character.'

function rowId(n: number): StringFieldId {
  return `row${n}` as StringFieldId
}

export function formNumberFromId(id: StringFieldId): number {
  return Number(id.replace('row', ''))
}

export const STRING_FIELD_IDS: StringFieldId[] = Array.from(
  { length: MAX_FORMS },
  (_, index) => rowId(index + 1),
)

const README_SAMPLES: Partial<Record<StringFieldId, string>> = {
  row1: 'abc',
  row2: 'defg',
  row3: 'hijkl',
  row4: 'm',
  row5: 'nopq',
}

function hintForForm(num: number): string {
  if (num <= 4) {
    return `Form ${num} — position ${num} in a batch of up to four (receive order).`
  }
  if (num === 5) {
    return 'Form 5 — often starts the next batch; may wait up to 5s for more lines.'
  }
  return `Form ${num} — send manually when ready; server batches by arrival order.`
}

export const STRING_FIELDS = Object.fromEntries(
  STRING_FIELD_IDS.map((id) => {
    const num = formNumberFromId(id)
    const sample = README_SAMPLES[id]
    return [
      id,
      {
        label: `Form ${num}`,
        placeholder: sample ? `e.g. ${sample}` : `Request text for form ${num}`,
        hint: hintForForm(num),
        validate: needsContent,
      },
    ]
  }),
) as Record<StringFieldId, FieldMeta>

export const README_SAMPLE_LINES = Object.fromEntries(
  STRING_FIELD_IDS.map((id) => [id, README_SAMPLES[id] ?? '']),
) as Record<StringFieldId, string>
