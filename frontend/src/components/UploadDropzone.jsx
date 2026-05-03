import { useCallback, useState } from "react";
import { UploadCloud, FileArchive, Github } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { cn } from "../lib/utils";

export default function UploadDropzone({ onUpload, onUploadGithub, status }) {
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState("");
  const [githubUrl, setGithubUrl] = useState("");

  const handleFiles = useCallback(
    (files) => {
      const [file] = files;
      if (!file) return;
      if (!file.name.endsWith(".zip")) {
        setFileName("Please upload a .zip file.");
        return;
      }
      setFileName(file.name);
      onUpload?.(file);
    },
    [onUpload],
  );

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    if (event.dataTransfer?.files?.length) {
      handleFiles(event.dataTransfer.files);
    }
  };

  const handleChange = (event) => {
    if (event.target.files?.length) {
      handleFiles(event.target.files);
    }
  };

  return (
    <div
      className={cn(
        "rounded-2xl border border-dashed border-white/[0.1] bg-card p-8 text-center transition-all duration-200",
        dragActive && "border-primary/40 bg-primary/[0.03]",
      )}
      onDragOver={(event) => {
        event.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
        <UploadCloud className="h-6 w-6 text-primary" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-foreground">
        Drop your project zip
      </h3>
      <p className="mt-1.5 text-xs text-muted-foreground">
        We parse frontend, backend, and SQL files to build a dependency graph.
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <Button variant="glow" asChild>
          <label className="cursor-pointer">
            Choose file
            <input
              type="file"
              accept=".zip"
              className="hidden"
              onChange={handleChange}
            />
          </label>
        </Button>
        <Button
          variant="outline"
          onClick={() => setFileName("")}
        >
          Reset
        </Button>
      </div>

      <div className="mt-6 border-t border-white/[0.1] pt-6 mx-auto max-w-sm w-full">
         <h3 className="mb-3 text-sm font-semibold text-foreground text-left">
           Or import from GitHub
         </h3>
         <div className="flex items-center gap-2">
           <Input 
             placeholder="https://github.com/user/repo" 
             value={githubUrl}
             onChange={(e) => setGithubUrl(e.target.value)}
             className="bg-transparent"
             onKeyDown={(e) => {
               if (e.key === 'Enter' && githubUrl) {
                 onUploadGithub?.(githubUrl);
               }
             }}
           />
           <Button 
             variant="glow" 
             disabled={!githubUrl}
             onClick={() => onUploadGithub?.(githubUrl)}
           >
             <Github className="h-4 w-4 mr-2" />
             Import
           </Button>
         </div>
      </div>


      {fileName && (
        <div className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <FileArchive className="h-3.5 w-3.5" />
          <span>{fileName}</span>
        </div>
      )}

      {status && (
        <p className="mt-3 text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
          {status}
        </p>
      )}
    </div>
  );
}
