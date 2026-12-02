import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  EventEmitter,
  Input,
  Output,
} from '@angular/core';
import {
  NgxTusUploaderService,
  UploadProgress,
} from './ngx-tus-uploader.service';

@Component({
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Default,
  selector: 'ngx-tus-uploader',
  templateUrl: './ngx-tus-uploader.component.html',
  styleUrls: ['./ngx-tus-uploader.component.scss'],
})
export class NgxTusUploaderComponent {
  @Input() endpoint = '';
  @Input() token = '';
  @Output() uploadingChange = new EventEmitter<boolean>();

  selectedFile: File | null = null;
  progress: UploadProgress | null = null;
  message = '';
  messageType = '';
  isUploading = false;
  isDragging = false;
  completed = false;
  private uploadId = 0;

  constructor(
    private uploader: NgxTusUploaderService,
    private cdr: ChangeDetectorRef
  ) {}

  get endpointValid(): boolean {
    try {
      const url = new URL(this.endpoint.trim());
      return (
        ['http:', 'https:'].includes(url.protocol) &&
        !url.username &&
        !url.password &&
        !url.hash
      );
    } catch {
      return false;
    }
  }

  get canUpload(): boolean {
    return (
      !!this.selectedFile &&
      this.endpointValid &&
      !this.isUploading &&
      !this.completed
    );
  }

  formatBytes(bytes: number): string {
    if (!bytes) return '0 B';
    const unit = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), 3);
    return `${Number((bytes / 1024 ** unit).toFixed(1))} ${
      ['B', 'KB', 'MB', 'GB'][unit]
    }`;
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) this.selectFile(input.files[0]);
    input.value = '';
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.isUploading) this.isDragging = true;
  }

  onDragLeave(event: DragEvent): void {
    if (
      !(event.relatedTarget instanceof Node) ||
      !(event.currentTarget as HTMLElement).contains(event.relatedTarget)
    ) {
      this.isDragging = false;
    }
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = false;
    if (this.isUploading) return;
    if (event.dataTransfer?.files.length !== 1) {
      this.message = 'Selecciona un solo archivo por carga.';
      this.messageType = 'error';
      return;
    }
    this.selectFile(event.dataTransfer.files[0]);
  }

  removeFile(): void {
    if (this.isUploading) return;
    this.selectedFile = null;
    this.resetStatus();
  }

  startUpload(): void {
    if (!this.canUpload || !this.selectedFile) return;
    const file = this.selectedFile;
    const id = ++this.uploadId;
    const token = this.token
      .trim()
      .replace(/^Bearer\s+/i, '')
      .trim();
    this.resetStatus();
    this.progress = { bytesUploaded: 0, bytesTotal: file.size, percentage: 0 };
    this.setUploading(true);
    try {
      this.uploader.startUpload(
        file,
        this.endpoint.trim(),
        token ? { scheme: 'Bearer', token } : undefined,
        { guid: crypto.randomUUID() },
        (progress) => {
          if (id !== this.uploadId) return;
          this.progress = {
            ...progress,
            percentage: Number.isFinite(progress.percentage)
              ? Math.min(100, Math.max(0, progress.percentage))
              : 0,
          };
          this.cdr.markForCheck();
        },
        () => {
          if (id !== this.uploadId) return;
          this.progress = {
            bytesUploaded: file.size,
            bytesTotal: file.size,
            percentage: 100,
          };
          this.completed = true;
          this.message = 'Archivo subido correctamente.';
          this.messageType = 'success';
          this.setUploading(false);
        },
        (error) => {
          if (id !== this.uploadId) return;
          this.message = error.message;
          this.messageType = 'error';
          this.setUploading(false);
        }
      );
    } catch (error) {
      this.message =
        error instanceof Error ? error.message : 'No se pudo iniciar la carga.';
      this.messageType = 'error';
      this.setUploading(false);
    }
  }

  cancelUpload(): void {
    if (!this.isUploading) return;
    ++this.uploadId;
    this.uploader.abortUpload();
    this.progress = null;
    this.message = 'Carga cancelada. Puedes volver a intentarlo.';
    this.messageType = 'info';
    this.setUploading(false);
  }

  private selectFile(file: File): void {
    if (this.isUploading) return;
    this.selectedFile = file;
    this.resetStatus();
  }

  private resetStatus(): void {
    this.progress = null;
    this.message = '';
    this.messageType = '';
    this.completed = false;
  }

  private setUploading(value: boolean): void {
    this.isUploading = value;
    this.uploadingChange.emit(value);
    this.cdr.markForCheck();
  }
}
