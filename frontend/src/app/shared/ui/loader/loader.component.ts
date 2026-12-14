import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
    selector: 'app-loader',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './loader.component.html',
    styleUrl: './loader.component.scss'
})
export class LoaderComponent {
    @Input()
    label = 'Loading...';

    @Input()
    size: 'sm' | 'md' | 'lg' = 'md';

    @Input()
    centered = true;

    @Input()
    fullPage = false;
}
