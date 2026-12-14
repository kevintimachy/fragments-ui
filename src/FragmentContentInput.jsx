import { isImageType } from './formats'

/**
 * The input for a fragment's data: a file picker for images,
 * or a textarea for text, JSON and YAML.
 */
export default function FragmentContentInput({
  id,
  type,
  text,
  onText,
  onFile,
}) {
  if (isImageType(type)) {
    return (
      <input
        id={id}
        type="file"
        accept={type}
        onChange={(event) => onFile(event.target.files?.[0] ?? null)}
        required
      />
    )
  }

  return (
    <textarea
      id={id}
      value={text}
      onChange={(event) => onText(event.target.value)}
      placeholder={
        type === 'application/json'
          ? '{ "hello": "world" }'
          : 'Write something to store in Fragments…'
      }
      rows="6"
      required
    />
  )
}
