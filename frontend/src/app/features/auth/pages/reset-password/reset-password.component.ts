import { CommonModule } from '@angular/common';
import { Component, ElementRef, inject, OnDestroy, QueryList, ViewChildren } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { ButtonComponent } from '../../../../shared/ui/button/button.component';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';
import { InputComponent } from '../../../../shared/ui/input/input.component';

const passwordsMatch = (control: AbstractControl): ValidationErrors | null =>
  control.get('password')?.value === control.get('confirmPassword')?.value ? null : { passwordMismatch: true };

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, ButtonComponent, IconComponent, InputComponent],
  templateUrl: './reset-password.component.html',
  styleUrls: ['../login-page/login-page.component.scss', './reset-password.component.scss']
})
export class ResetPasswordComponent implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  @ViewChildren('codeInput') private codeInputs!: QueryList<ElementRef<HTMLInputElement>>;

  readonly email = this.route.snapshot.queryParamMap.get('email')?.trim().toLowerCase() ?? '';
  readonly digits = ['', '', '', '', '', ''];
  readonly passwordForm = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required]
  }, { validators: passwordsMatch });

  step: 'verify' | 'password' = 'verify';
  resetToken = '';
  isLoading = false;
  isResending = false;
  errorMessage = '';
  resendMessage = '';
  cooldownSeconds = 60;
  readonly invalidRequest = !this.email;
  private timer?: ReturnType<typeof setInterval>;

  constructor() { this.startTimer(); }

  get maskedEmail(): string {
    const [name, domain] = this.email.split('@');
    if (!name || !domain) return this.email;
    return `${name.slice(0, 2)}${'*'.repeat(Math.max(2, name.length - 2))}@${domain}`;
  }

  get passwordError(): string {
    const control = this.passwordForm.controls.password;
    if (!control.touched) return '';
    if (control.hasError('required')) return 'Password is required';
    return control.hasError('minlength') ? 'Password must be at least 8 characters' : '';
  }

  get confirmError(): string {
    const control = this.passwordForm.controls.confirmPassword;
    if (!control.touched) return '';
    if (control.hasError('required')) return 'Please confirm your password';
    return this.passwordForm.hasError('passwordMismatch') ? 'Passwords do not match' : '';
  }

  onDigitInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const digit = input.value.replace(/\D/g, '').slice(-1);
    this.digits[index] = digit;
    input.value = digit;
    this.errorMessage = '';
    if (digit && index < 5) this.focusDigit(index + 1);
  }

  onDigitKeydown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Backspace' && !this.digits[index] && index > 0) this.focusDigit(index - 1);
    if (event.key === 'ArrowLeft' && index > 0) { event.preventDefault(); this.focusDigit(index - 1); }
    if (event.key === 'ArrowRight' && index < 5) { event.preventDefault(); this.focusDigit(index + 1); }
    if (event.key === 'Enter') this.verifyCode();
  }

  onPaste(event: ClipboardEvent): void {
    const code = event.clipboardData?.getData('text').replace(/\D/g, '').slice(0, 6) ?? '';
    if (!code) return;
    event.preventDefault();
    this.digits.forEach((_, index) => this.digits[index] = code[index] ?? '');
    setTimeout(() => {
      this.codeInputs.forEach((item, index) => item.nativeElement.value = this.digits[index]);
      this.focusDigit(Math.min(code.length, 6) - 1);
    });
  }

  verifyCode(): void {
    const code = this.digits.join('');
    if (this.invalidRequest || code.length !== 6 || this.isLoading) {
      this.errorMessage = code.length !== 6 ? 'Please enter the complete 6-digit code.' : 'Request a new verification code.';
      return;
    }
    this.isLoading = true;
    this.errorMessage = '';
    this.auth.verifyResetCode(this.email, code).subscribe({
      next: response => {
        this.resetToken = response.resetToken;
        this.step = 'password';
        this.isLoading = false;
      },
      error: error => {
        this.errorMessage = error.message || 'The verification code is invalid or expired.';
        this.isLoading = false;
      }
    });
  }

  submitPassword(): void {
    if (this.passwordForm.invalid || !this.resetToken || this.isLoading) {
      this.passwordForm.markAllAsTouched();
      return;
    }
    this.isLoading = true;
    this.errorMessage = '';
    this.auth.resetPassword(this.email, this.resetToken, this.passwordForm.getRawValue().password).subscribe({
      next: () => this.router.navigate(['/auth/login'], { queryParams: { reset: 'success' } }),
      error: error => {
        this.errorMessage = error.message || 'Your verification session has expired. Request a new code.';
        this.isLoading = false;
      }
    });
  }

  resend(): void {
    if (this.cooldownSeconds > 0 || this.isResending || !this.email) return;
    this.isResending = true;
    this.errorMessage = '';
    this.resendMessage = '';
    this.auth.forgotPassword(this.email).subscribe({
      next: response => {
        this.resendMessage = response.message;
        this.digits.fill('');
        this.codeInputs?.forEach(item => item.nativeElement.value = '');
        this.cooldownSeconds = 60;
        this.startTimer();
      },
      error: error => {
        this.errorMessage = error.message || 'The code could not be resent.';
        this.isResending = false;
      },
      complete: () => this.isResending = false
    });
  }

  ngOnDestroy(): void { if (this.timer) clearInterval(this.timer); }

  private focusDigit(index: number): void { this.codeInputs.get(index)?.nativeElement.focus(); }

  private startTimer(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => {
      if (this.cooldownSeconds > 0) this.cooldownSeconds--;
      else if (this.timer) clearInterval(this.timer);
    }, 1000);
  }
}
