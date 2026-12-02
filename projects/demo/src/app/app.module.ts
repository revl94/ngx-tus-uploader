import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';

import { AppComponent } from './app.component';
import { NgxTusUploaderModule } from 'ngx-tus-uploader';

@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, FormsModule, NgxTusUploaderModule],
  providers: [],
  bootstrap: [AppComponent],
})
export class AppModule {}
