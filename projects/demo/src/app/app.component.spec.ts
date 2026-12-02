import { FormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { NgxTusUploaderComponent } from 'ngx-tus-uploader';
import { provideZoneChangeDetection } from '@angular/core';
import { NgxTusUploaderModule } from 'ngx-tus-uploader';
import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NgxTusUploaderModule, FormsModule],
      providers: [provideZoneChangeDetection()],
      declarations: [AppComponent],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it(`should have as title 'demo'`, () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app.title).toEqual('demo');
  });

  it('should render the uploader', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(
      compiled.querySelector('ngx-tus-uploader input[type="file"]')
    ).not.toBeNull();
  });

  it('passes the connection fields to the uploader and locks them during upload', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const endpoint: HTMLInputElement =
      fixture.nativeElement.querySelector('#endpoint');
    const token: HTMLInputElement =
      fixture.nativeElement.querySelector('#token');
    endpoint.value = 'https://uploads.example.com/files/';
    endpoint.dispatchEvent(new Event('input'));
    token.value = 'demo-token';
    token.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    const uploader = fixture.debugElement.query(
      By.directive(NgxTusUploaderComponent)
    ).componentInstance as NgxTusUploaderComponent;
    expect(uploader.endpoint).toBe(endpoint.value);
    expect(uploader.token).toBe('demo-token');
    expect(token.type).toBe('password');
    uploader.uploadingChange.emit(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(endpoint.disabled).toBeTrue();
    expect(token.disabled).toBeTrue();
    uploader.uploadingChange.emit(false);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(endpoint.disabled).toBeFalse();
  });
});
