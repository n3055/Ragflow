import { useState } from "react";

export default function SidebarRight() {
  const [uploadedFiles, setUploadedFiles] = useState([]);

  const handleFileUpload = async (event) => {
    const files = event.target.files;
    if (!files.length) return;

    for (let file of files) {
      const formData = new FormData();
      formData.append("file", file);

      try {
        const response = await fetch("http://localhost:8000/UploadFile", {
          method: "POST",
          body: formData,
        });

        if (!response.ok) {
          throw new Error("Upload failed");
        }

        const result = await response.json();
        console.log("Upload success:", result);

        // Update UI with uploaded file
        setUploadedFiles((prev) => [
          ...prev,
          {
            name: file.name,
            size: (file.size / (1024 * 1024)).toFixed(2) + " MB",
          },
        ]);
      } catch (error) {
        console.error("Error uploading file:", error);
      }
    }
  };

  return (
    <div className="p-4">
      <h2 className="text-lg mb-4 font-semibold text-white">Documents</h2>

      {/* Upload area */}
      <div
        className="border-2 border-dashed border-[#4C82FB]
             p-6 rounded-xl text-center cursor-pointer hover:bg-[#2a2a2a]"
      >
        <label className="cursor-pointer">
          <input
            type="file"
            accept="application/pdf"
            multiple
            className="hidden"
            onChange={handleFileUpload}
          />
          Upload PDFs and start chatting.
        </label>
      </div>

      {/* Uploaded files list */}
      {uploadedFiles.length > 0 && (
        <ul className="mt-4 space-y-2">
          {uploadedFiles.map((file, index) => (
            <li
              key={index}
              className="p-3 rounded-lg 
                        bg-[#1c1c1c] hover:bg-[#2a2a2a] flex justify-between"
            >
              <span className="text-sm text-white truncate">{file.name}</span>
              <span className="text-xs text-gray-500">{file.size}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Fallback message */}
      {uploadedFiles.length === 0 && (
        <div className="mt-4 text-gray-500 text-sm text-center">
          No documents uploaded
        </div>
      )}
    </div>
  );
}
