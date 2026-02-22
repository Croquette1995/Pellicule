import { Injectable } from '@angular/core';
import {Capacitor} from '@capacitor/core';
import {AppPlatform} from '../models/app-platform.type';

@Injectable({
  providedIn: 'root',
})
export class PlatformService {
  readonly platform: AppPlatform = Capacitor.getPlatform() as AppPlatform;
  readonly isNative = Capacitor.isNativePlatform();
  readonly isIos = this.platform === 'ios';
  readonly isAndroid = this.platform === 'android';
}
