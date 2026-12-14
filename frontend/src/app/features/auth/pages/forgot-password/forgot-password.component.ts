import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { ButtonComponent } from '../../../../shared/ui/button/button.component';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';
import { InputComponent } from '../../../../shared/ui/input/input.component';

@Component({
  selector: 'app-forgot-password', standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, ButtonComponent, IconComponent, InputComponent],
  templateUrl: './forgot-password.component.html',
  styleUrls: ['../login-page/login-page.component.scss', './forgot-password.component.scss']
})
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  form = this.fb.nonNullable.group({ email: ['', [Validators.required, Validators.email]] });
  isLoading = false; errorMessage = '';

  get emailError(): string {
    const control = this.form.controls.email;
    if (!control.touched) return '';
    if (control.hasError('required')) return 'Email is required';
    return control.hasError('email') ? 'Enter a valid email address' : '';
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.isLoading = true; this.errorMessage = '';
    this.auth.forgotPassword(this.form.getRawValue().email).subscribe({
      next: () => this.router.navigate(['/auth/reset-password'], { queryParams: { email: this.form.getRawValue().email.trim().toLowerCase() } }),
      error: error => { this.errorMessage = error.message || 'The request could not be completed.'; this.isLoading = false; },
      complete: () => this.isLoading = false
    });
  }

}
