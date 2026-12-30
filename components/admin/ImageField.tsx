'use client';

import Field from './Field';

export default function ImageField({
  value,
  uploading,
  onChange,
  onPickFile,
}: {
  value: string;
  uploading: boolean;
  onChange: (url: string) => void;
  onPickFile: (file: File) => void;
}) {
  return (
    <>
      {value ? <img src={value} alt="" /> : null}
      <Field label="Upload new image" hint="PNG, JPG, WEBP or GIF, max 5 MB" htmlFor="kd-image-file">
        <input
          id="kd-image-file"
          className="a-input"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          disabled={uploading}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onPickFile(file);
            e.target.value = '';
          }}
        />
      </Field>
      <Field label="Image URL" hint={uploading ? 'Uploading…' : undefined} htmlFor="kd-image-url">
        <input id="kd-image-url" className="a-input" value={value} onChange={(e) => onChange(e.target.value)} />
      </Field>
    </>
  );
}
