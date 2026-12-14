import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { ButtonComponent } from '../../../../shared/ui/button/button.component';
import { IconComponent } from '../../../../shared/ui/icon/icon.component';
import { InputComponent } from '../../../../shared/ui/input/input.component';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ReactiveFormsModule,
    InputComponent,
    ButtonComponent,
    IconComponent
  ],
  templateUrl: './login-page.component.html',
  styleUrls: ['./login-page.component.scss']
})
export class LoginPageComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  isLoading = false;
  errorMessage = '';
  successMessage = '';
  private returnUrl = '/home';

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  ngOnInit(): void {
    const registered = this.route.snapshot.queryParamMap.get('registered');
    const reset = this.route.snapshot.queryParamMap.get('reset');
    const requestedUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    if (requestedUrl?.startsWith('/') && !requestedUrl.startsWith('//') && !requestedUrl.startsWith('/auth')) {
      this.returnUrl = requestedUrl;
    }

    if (registered === 'success') {
      this.successMessage = 'Account created successfully. Please sign in.';
    } else if (reset === 'success') {
      this.successMessage = 'Password reset successfully. Sign in with your new password.';
    }
  }

  get emailError(): string {
    const control = this.loginForm.controls.email;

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
    const control = this.loginForm.controls.password;

    if (!control.touched) {
      return '';
    }

    return control.hasError('required')
      ? 'Password is required'
      : '';
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.authService
      .login(this.loginForm.getRawValue() as any)
      .subscribe({
        next: () => {
          this.router.navigateByUrl(this.returnUrl);
        },

        error: (err) => {
          this.errorMessage = err.message || 'Login failed';
          this.isLoading = false;
        },

        complete: () => {
          this.isLoading = false;
        }
      });
  }
}
