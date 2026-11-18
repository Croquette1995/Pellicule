import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ToastComponent } from './toast.component';
import { ToastMessage, ToastService } from '../../services/toast.service';
import { PlatformService } from '../../services/platform';

describe('ToastComponent', () => {
  let currentToastSig: ReturnType<typeof signal<ToastMessage | null>>;
  let mockPlatformService: {
    platform: 'web' | 'android' | 'ios';
    isNative: boolean;
    isIos: boolean;
    isAndroid: boolean;
  };
  let fixture: ComponentFixture<ToastComponent>;

  beforeEach(async () => {
    currentToastSig = signal<ToastMessage | null>({
      id: 'toast-1',
      headline: 'Notice enregistrée',
      message: 'Ajoutée au registre.',
      title: 'ARCHIVAGE',
      type: 'success',
    });

    mockPlatformService = {
      platform: 'web',
      isNative: false,
      isIos: false,
      isAndroid: false,
    };

    await TestBed.configureTestingModule({
      imports: [ToastComponent],
      providers: [
        {
          provide: ToastService,
          useValue: {
            currentToast: currentToastSig,
            clear: vi.fn(),
          },
        },
        { provide: PlatformService, useValue: mockPlatformService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ToastComponent);
    fixture.detectChanges();
  });

  it('should position toast with safe-area horizontal limits and web bottom offset', () => {
    const alertEl = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]') as HTMLElement;
    expect(alertEl).toBeTruthy();
    expect(alertEl.className).toContain('bottom-[calc(1.5rem+var(--sab))]');
    expect(alertEl.className).toContain('left-[calc(var(--sal)+0.75rem)]');
    expect(alertEl.className).toContain('right-[calc(var(--sar)+0.75rem)]');
  });

  it('should position toast above bottom dock when running on native platform', () => {
    mockPlatformService.platform = 'android';
    mockPlatformService.isNative = true;
    mockPlatformService.isAndroid = true;

    const nativeFixture = TestBed.createComponent(ToastComponent);
    nativeFixture.detectChanges();

    const alertEl = (nativeFixture.nativeElement as HTMLElement).querySelector('[role="alert"]') as HTMLElement;
    expect(alertEl.className).toContain('bottom-[calc(5.25rem+var(--sab))]');
  });
});
