import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { SnackbarComponent } from './shared/ui/snackbar/snackbar.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SnackbarComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  constructor(){
    // This is just to ensure that the AuthService is instantiated when the app starts, 
    // which can be useful for initializing authentication state or refreshing tokens.
    inject(AuthService);
  }
  title = 'ORQIST';
}
