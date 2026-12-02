import { CommonModule } from '@angular/common';
import { provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NgxTusUploaderComponent } from './ngx-tus-uploader.component';
import { NgxTusUploaderService } from './ngx-tus-uploader.service';

describe('NgxTusUploaderComponent', () => {
  let component: NgxTusUploaderComponent;
  let fixture: ComponentFixture<NgxTusUploaderComponent>;
  let uploader: jasmine.SpyObj<NgxTusUploaderService>;

  beforeEach(async () => {
    uploader = jasmine.createSpyObj('NgxTusUploaderService', [
      'startUpload',
      'abortUpload',
    ]);
    await TestBed.configureTestingModule({
      declarations: [NgxTusUploaderComponent],
      imports: [CommonModule],
      providers: [
        provideZoneChangeDetection(),
        { provide: NgxTusUploaderService, useValue: uploader },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(NgxTusUploaderComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput(
      'endpoint',
      'https://uploads.example.com/files/'
    );
    fixture.detectChanges();
  });

  function selectFile(): File {
    const file = new File(['test upload'], 'test.txt', { type: 'text/plain' });
    const input: HTMLInputElement =
      fixture.nativeElement.querySelector('input');
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    return file;
  }

  it('disables upload until a file is selected', () => {
    const button: HTMLButtonElement =
      fixture.nativeElement.querySelector('.upload-button');
    expect(button.disabled).toBeTrue();
    const file = selectFile();
    expect(component.selectedFile).toBe(file);
    expect(button.disabled).toBeFalse();
  });

  it('renders asynchronous progress and completion', async () => {
    const file = selectFile();
    fixture.nativeElement.querySelector('.upload-button').click();
    fixture.detectChanges();
    expect(uploader.startUpload.calls.mostRecent().args[0]).toBe(file);
    expect(
      fixture.nativeElement.querySelector('.cancel-button')
    ).not.toBeNull();
    const args = uploader.startUpload.calls.mostRecent().args;

    await new Promise<void>((resolve) =>
      setTimeout(() => {
        args[4]({ bytesUploaded: 5, bytesTotal: 10, percentage: 50 });
        resolve();
      })
    );
    fixture.detectChanges();
    const progress: HTMLElement =
      fixture.nativeElement.querySelector('.progress-bar');
    expect(
      fixture.nativeElement.querySelector('.progress-caption').textContent
    ).toContain('50%');
    expect(progress.style.width).toBe('50%');

    args[5]();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[role="alert"]').textContent
    ).toContain('Archivo subido correctamente.');
    expect(fixture.nativeElement.querySelector('.cancel-button')).toBeNull();
  });

  it('renders an upload error and enables retry', () => {
    selectFile();
    component.startUpload();
    uploader.startUpload.calls.mostRecent().args[6](new Error('Upload failed'));
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[role="alert"]').textContent
    ).toContain('Upload failed');
    expect(
      fixture.nativeElement.querySelector('.upload-button').disabled
    ).toBeFalse();
  });

  it('cancels the upload and clears progress', () => {
    selectFile();
    component.startUpload();
    uploader.startUpload.calls
      .mostRecent()
      .args[4]({ bytesUploaded: 5, bytesTotal: 10, percentage: 50 });
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.cancel-button').click();
    fixture.detectChanges();
    expect(uploader.abortUpload).toHaveBeenCalled();
    expect(
      fixture.nativeElement.querySelector('.progress-container')
    ).toBeNull();
    expect(
      fixture.nativeElement.querySelector('[role="alert"]').textContent
    ).toContain('Carga cancelada.');
  });

  it('passes the configured URL and normalized Bearer token to the service', () => {
    fixture.componentRef.setInput(
      'endpoint',
      ' https://uploads.example.com/custom/ '
    );
    fixture.componentRef.setInput('token', ' Bearer test-token ');
    selectFile();
    component.startUpload();
    const args = uploader.startUpload.calls.mostRecent().args;
    expect(args[1]).toBe('https://uploads.example.com/custom/');
    expect(args[2]).toEqual({ scheme: 'Bearer', token: 'test-token' });
    expect(args[3].guid).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('allows a server without authentication', () => {
    selectFile();
    component.startUpload();
    expect(uploader.startUpload.calls.mostRecent().args[2]).toBeUndefined();
  });

  it('prevents uploading with a missing or unsupported URL', () => {
    selectFile();
    for (const endpoint of [
      '',
      'not-a-url',
      'ftp://example.com/files',
      'https://user:pass@example.com/files',
    ]) {
      fixture.componentRef.setInput('endpoint', endpoint);
      fixture.detectChanges();
      component.startUpload();
      expect(
        fixture.nativeElement.querySelector('.upload-button').disabled
      ).toBeTrue();
    }
    expect(uploader.startUpload).not.toHaveBeenCalled();
  });

  it('accepts a dropped file and rejects multiple files', () => {
    const transfer = new DataTransfer();
    const file = new File(['test'], 'dropped.txt');
    transfer.items.add(file);
    const zone = fixture.nativeElement.querySelector('.dropzone');
    zone.dispatchEvent(
      new DragEvent('drop', { dataTransfer: transfer, cancelable: true })
    );
    fixture.detectChanges();
    expect(component.selectedFile).toBe(file);
    transfer.items.add(new File(['second'], 'second.txt'));
    zone.dispatchEvent(
      new DragEvent('drop', { dataTransfer: transfer, cancelable: true })
    );
    fixture.detectChanges();
    expect(component.selectedFile).toBe(file);
    expect(
      fixture.nativeElement.querySelector('[role="alert"]').textContent
    ).toContain('un solo archivo');
  });

  it('ignores late callbacks after cancellation', () => {
    selectFile();
    component.startUpload();
    const callbacks = uploader.startUpload.calls.mostRecent().args;
    component.cancelUpload();
    callbacks[4]({ bytesUploaded: 10, bytesTotal: 10, percentage: 100 });
    callbacks[5]();
    expect(component.progress).toBeNull();
    expect(component.completed).toBeFalse();
    expect(component.message).toContain('Carga cancelada');
  });

  it('locks file selection during upload and resets for another file after success', () => {
    const original = selectFile();
    component.startUpload();
    component.removeFile();
    expect(component.selectedFile).toBe(original);
    uploader.startUpload.calls.mostRecent().args[5]();
    expect(component.canUpload).toBeFalse();
    selectFile();
    expect(component.completed).toBeFalse();
    expect(component.canUpload).toBeTrue();
  });
});
