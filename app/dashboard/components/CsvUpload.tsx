"use client";

import { useState, useRef } from "react";
import { Upload } from "lucide-react";
import { showToast } from "./ui/Toast";

interface CsvUploadProps {
  suiteId: string;
  onUploaded: () => void;
}

export function CsvUpload({ suiteId, onUploaded }: CsvUploadProps) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleUpload(file: File) {
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch(`/api/suites/${suiteId}/prompts/uploadcsv`, {
      method: "POST",
      body: formData,
    });

    setUploading(false);
    if (res.ok) {
      const data = await res.json();
      showToast(`Imported ${data.imported} prompts from CSV`, "success");
      onUploaded();
    } else {
      const err = await res.json();
      showToast(err.error || "CSV upload failed", "error");
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith(".csv")) {
      handleUpload(file);
    } else {
      showToast("Please upload a .csv file", "error");
    }
  }

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      className="rounded-lg border-2 border-dashed border-zinc-300 hover:border-indigo-400 transition-colors p-6 text-center"
    >
      <Upload className="h-8 w-8 text-zinc-400 mx-auto mb-2" />
      <p className="text-sm text-zinc-600 mb-1">
        {uploading ? "Uploading..." : "Drag & drop a CSV file, or"}
      </p>
      <label className="cursor-pointer inline-block">
        <span className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
          browse files
        </span>
        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleUpload(file);
          }}
        />
      </label>
      <p className="text-xs text-zinc-400 mt-2">
        CSV must have a <code className="bg-zinc-100 px-1 rounded">prompt</code> column.
        Optional: <code className="bg-zinc-100 px-1 rounded">expected</code> column.
      </p>
    </div>
  );
}
