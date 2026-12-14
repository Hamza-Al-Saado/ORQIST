import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { ButtonComponent } from '../../../../shared/ui/button/button.component';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';
import { InputComponent } from '../../../../shared/ui/input/input.component';

export function passwordMatchValidator(
  control: AbstractControl
): ValidationErrors | null {
  const password = control.get('password')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;

  if (password !== confirmPassword) {
    return {
      passwordMismatch: true
    };
  }

  return null;
}

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    InputComponent,
    ButtonComponent,
    IconComponent
  ],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.scss']
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  isLoading = false;
  errorMessage = '';

  registerForm = this.fb.group({
    clientName: ['', [Validators.required, Validators.minLength(2)]],
    adminName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', Validators.required],
    phoneNumber: ['', Validators.required]
  }, { validators: passwordMatchValidator });

  get clientNameError(): string {
    return this.getRequiredError('clientName', 'Client name is required');
  }

  get adminNameError(): string {
    return this.getRequiredError('adminName', 'Administrator name is required');
  }

  get phoneError(): string {
    return this.getRequiredError('phoneNumber', 'Phone number is required');
  }

  get emailError(): string {
    const control = this.registerForm.controls.email;

    if (!control.touched) {
      return '';
    }

    if (control.hasError('required')) {
      return 'Email is required';
    }

    if (control.hasError('email')) {
      return 'Enter a valid email address';
    }

    return '';
  }

  get passwordError(): string {
    const control = this.registerForm.controls.password;

    if (!control.touched) {
      return '';
    }

    if (control.hasError('required')) {
      return 'Password is required';
    }

    if (control.hasError('minlength')) {
      return 'Password must be at least 6 characters';
    }

    return '';
  }

  get confirmPasswordError(): string {
    const control = this.registerForm.controls.confirmPassword;

    if (!control.touched) {
      return '';
    }

    if (control.hasError('required')) {
      return 'Please confirm your password';
    }

    if (this.registerForm.hasError('passwordMismatch')) {
      return 'Passwords do not match';
    }

    return '';
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.authService.register(this.registerForm.getRawValue() as any).subscribe({
      next: () => {
        this.router.navigate(['/auth/login'], {
          queryParams: {
            registered: 'success'
          }
        });
      },

      error: (err) => {
        this.errorMessage = err.message || 'Registration failed';
        this.isLoading = false;
      },

      complete: () => {
        this.isLoading = false;
      }
    });
  }

  private getRequiredError(
    controlName: 'clientName' | 'adminName' | 'phoneNumber',
    message: string
  ): string {
    const control = this.registerForm.controls[controlName];

    return control.touched && control.hasError('required')
      ? message
      : '';
  }
}
