import { useState, useRef } from "react";
import { Label } from "@/components/ui/label";
import { X, Upload, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface PosterUploadFieldProps {
  label?: string;
  value: string;
  onChange: (value: string, width?: number, height?: number) => void;
  required?: boolean;
}

export default function PosterUploadField({
  label = "Tournament Poster",
  value,
  onChange,
  required = false
}: PosterUploadFieldProps) {
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file.",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image under 10MB.",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    try {
      // Read as data URL
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = dataUrl;
      });

      // Clamp aspect ratio between 0.75 (portrait max) and 2.0 (wide) for reasonable display
      const aspectRatio = Math.min(2.0, Math.max(0.75, img.width / img.height));
      const maxDimension = 1280;
      let canvasWidth: number, canvasHeight: number;

      if (aspectRatio >= 1) {
        canvasWidth = maxDimension;
        canvasHeight = Math.round(maxDimension / aspectRatio);
      } else {
        canvasHeight = maxDimension;
        canvasWidth = Math.round(maxDimension * aspectRatio);
      }

      canvasWidth = Math.max(canvasWidth, 200);
      canvasHeight = Math.max(canvasHeight, 200);

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not get canvas context');

      canvas.width = canvasWidth;
      canvas.height = canvasHeight;
      ctx.drawImage(img, 0, 0, canvasWidth, canvasHeight);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => b ? resolve(b) : reject(new Error('Failed to create blob')), 'image/jpeg', 0.9);
      });

      const formData = new FormData();
      formData.append('file', blob, 'poster.jpg');

      const uploadResponse = await fetch('/api/objects/upload', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      });

      if (!uploadResponse.ok) throw new Error('Upload failed');

      const data = await uploadResponse.json();
      onChange(data.fileUrl || data.url, canvasWidth, canvasHeight);

      toast({
        title: "Poster saved",
        description: "Your tournament poster has been saved.",
      });
    } catch (error) {
      toast({
        title: "Upload failed",
        description: "Failed to upload the poster. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveImage = () => {
    onChange("");
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-3">
      <Label>
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </Label>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
        data-testid="input-poster-upload"
      />

      {isUploading ? (
        <div className="w-full h-24 border border-dashed rounded-lg flex items-center justify-center">
          <div className="flex flex-col items-center gap-2 text-muted-foreground">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="text-sm">Uploading poster...</span>
          </div>
        </div>
      ) : !value ? (
        <Button
          type="button"
          variant="outline"
          onClick={handleUploadClick}
          className="w-full h-24 border-dashed"
          data-testid="poster-upload-dropzone"
        >
          <div className="flex flex-col items-center gap-2">
            <Upload className="w-6 h-6" />
            <span className="text-sm">Upload Tournament Poster</span>
          </div>
        </Button>
      ) : (
        <div className="space-y-2">
          <div
            className="relative rounded-lg border overflow-hidden bg-muted h-32"
            data-testid="poster-preview"
          >
            <img
              src={value}
              alt="Tournament Poster"
              className="w-full h-full object-cover"
            />
            <Button
              type="button"
              variant="destructive"
              size="icon"
              className="absolute top-2 right-2"
              onClick={handleRemoveImage}
              data-testid="button-remove-poster"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleUploadClick}
            className="w-full"
            data-testid="button-change-poster"
          >
            <Upload className="w-4 h-4 mr-2" />
            Change Poster
          </Button>
        </div>
      )}
    </div>
  );
}
