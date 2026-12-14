import { Component, forwardRef, Input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { InputType } from './input.types';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-input',
  standalone: true,
  imports: [CommonModule, IconComponent],
  templateUrl: './input.component.html',
  styleUrls: ['./input.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputComponent),
      multi: true
    }
  ]
})
export class InputComponent implements ControlValueAccessor {
  private static nextId = 0;

  @Input() label = '';
  @Input() placeholder = '';
  @Input() type: InputType = 'text';
  @Input() error = '';
  @Input() disabled = false;
  @Input() fullWidth = true;
  @Input() inputId = `app-input-${InputComponent.nextId++}`;

  get errorId(): string { return `${this.inputId}-error`; }

  value = '';
  showPassword = signal(false);

  // =========================================
  // CONTROL VALUE ACCESSOR
  // =========================================

  onChange: any = () => {};
  onTouched: any = () => {};

  writeValue(value: string): void {
    this.value = value || '';
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  // =========================================
  // EVENTS
  // =========================================
  onInput(event: Event): void {
    const value = (
      event.target as HTMLInputElement
    ).value;

    this.value = value;

    this.onChange(value);
  }

  togglePassword(): void {
    this.showPassword.update(v => !v);
  }

  get inputType(): string {

    if (this.type !== 'password') {
      return this.type;
    }

    return this.showPassword()
      ? 'text'
      : 'password';
  }

}
