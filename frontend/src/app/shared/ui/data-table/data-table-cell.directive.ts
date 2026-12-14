import { Directive, Input, TemplateRef } from '@angular/core';

@Directive({
    selector: 'ng-template[appDataTableCell]',
    standalone: true
})
export class DataTableCellDirective {
    @Input('appDataTableCell')
    key = '';

    constructor(public readonly templateRef: TemplateRef<unknown>) {}
}
