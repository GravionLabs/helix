import type { Type } from '@angular/core';
import { ButtonBasic } from './examples/button/basic/button-basic';
import { DataTableBasic } from './examples/data-table/basic/data-table-basic';
import { DatePickerBasic } from './examples/date-picker/basic/date-picker-basic';
import { DialogBasic } from './examples/dialog/basic/dialog-basic';
import { SelectBasic } from './examples/select/basic/select-basic';

/**
 * The examples of the `embed` route, by the name a documentation page uses (`<!-- example: button/basic -->`).
 * The name is the folder of the example below `examples/`: the docs site shows the files of that folder as
 * its code, and its tests fail when this list and the folders differ.
 */
export const EXAMPLES: Readonly<Record<string, Type<unknown>>> = {
  'button/basic': ButtonBasic,
  'data-table/basic': DataTableBasic,
  'date-picker/basic': DatePickerBasic,
  'dialog/basic': DialogBasic,
  'select/basic': SelectBasic,
};
