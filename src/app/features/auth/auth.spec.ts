import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuthService } from '@services/authService';
import { DXCUserInteraction } from 'dexie-cloud-addon';
import { vi } from 'vitest';
import { AuthComponent } from './auth';

describe('AuthComponent', () => {
  let fixture: ComponentFixture<AuthComponent>;
  let component: AuthComponent;
  let uiSignal: ReturnType<typeof signal<DXCUserInteraction | undefined>>;
  let mockAuthService: {
    ui: ReturnType<typeof signal<DXCUserInteraction | undefined>>;
    submit: ReturnType<typeof vi.fn>;
    cancel: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    uiSignal = signal<DXCUserInteraction | undefined>(undefined);
    mockAuthService = {
      ui: uiSignal,
      submit: vi.fn(),
      cancel: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [AuthComponent],
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    }).compileComponents();

    fixture = TestBed.createComponent(AuthComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should keep ui-modal closed when ui signal is undefined', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('ui-modal')).toBeTruthy();
    expect(el.querySelector('form')).toBeNull();
  });

  it('should render email prompt inside ui-modal with subtitle and submit on form submit', () => {
    uiSignal.set({
      type: 'email',
      title: 'Enter email',
      alerts: [],
      fields: { email: { type: 'text', placeholder: 'Enter email' } },
      submitLabel: 'Submit',
      cancelLabel: 'Cancel',
      onSubmit: vi.fn(),
      onCancel: vi.fn(),
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain("SAUF-CONDUIT D'ARCHIVAGE");
    expect(el.textContent).toContain('Identification du registre');

    const input = el.querySelector('ui-input input') as HTMLInputElement;
    expect(input).toBeTruthy();
    input.value = 'alice@pellicule.fr';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const form = el.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(mockAuthService.submit).toHaveBeenCalledWith({ email: 'alice@pellicule.fr' });
  });

  it('should reset form params when transitioning from email step to otp step', () => {
    uiSignal.set({
      type: 'email',
      title: 'Enter email',
      alerts: [],
      fields: { email: { type: 'text', placeholder: 'Enter email' } },
      submitLabel: 'Submit',
      cancelLabel: 'Cancel',
      onSubmit: vi.fn(),
      onCancel: vi.fn(),
    });
    fixture.detectChanges();

    component.updateField('email', 'alice@pellicule.fr');
    expect(component.params()).toEqual({ email: 'alice@pellicule.fr' });

    uiSignal.set({
      type: 'otp',
      title: 'Enter OTP',
      alerts: [
        {
          type: 'info',
          messageCode: 'OTP_SENT',
          message: 'A One-Time password has been sent to {email}',
          messageParams: { email: 'alice@pellicule.fr' },
        },
      ],
      fields: { otp: { type: 'text', label: 'OTP' } },
      submitLabel: 'Submit',
      cancelLabel: 'Cancel',
      onSubmit: vi.fn(),
      onCancel: vi.fn(),
    });
    fixture.detectChanges();

    expect(component.params()).toEqual({});
    expect(component.isSubmitting()).toBe(false);

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain("Un code à usage unique vient d'être envoyé à alice@pellicule.fr.");

    component.updateField('otp', '123456');
    component.onSubmit();
    expect(mockAuthService.submit).toHaveBeenCalledWith({ otp: '123456' });
  });

  it('should render warning alert on logout-confirmation and support cancel', () => {
    uiSignal.set({
      type: 'logout-confirmation',
      title: 'Confirm Logout',
      alerts: [
        {
          type: 'warning',
          messageCode: 'LOGOUT_CONFIRMATION',
          message: '{numUnsyncedChanges} unsynced changes will get lost!',
          messageParams: { numUnsyncedChanges: '3', currentUserId: 'u1' },
        },
      ],
      fields: {},
      submitLabel: 'Confirm logout',
      cancelLabel: 'Cancel',
      onSubmit: vi.fn(),
      onCancel: vi.fn(),
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const alertEl = el.querySelector('[role="alert"]');
    expect(alertEl?.textContent).toContain('3 modification(s) locale(s) non synchronisée(s)');

    const buttons = Array.from(el.querySelectorAll('ui-button button'));
    const cancelBtn = buttons.find((b) => b.textContent?.includes('Annuler')) as HTMLButtonElement;
    expect(cancelBtn).toBeTruthy();
    cancelBtn.click();
    expect(mockAuthService.cancel).toHaveBeenCalled();
  });

  it('should hide cancel button for non-cancellable message-alert and format error alerts', () => {
    uiSignal.set({
      type: 'message-alert',
      title: 'Alerte archive',
      alerts: [
        {
          type: 'error',
          messageCode: 'INVALID_OTP',
          message: 'Invalid OTP',
          messageParams: {},
        },
      ],
      fields: {},
      submitLabel: 'OK',
      cancelLabel: null,
      onSubmit: vi.fn(),
      onCancel: vi.fn(),
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Le code saisi est invalide ou expiré');
    expect(el.textContent).not.toContain('Annuler');
    expect(el.textContent).toContain('Compris');
  });
});
