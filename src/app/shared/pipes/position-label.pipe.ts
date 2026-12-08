import { Pipe, PipeTransform } from '@angular/core';
import { POSITION_NAMES } from '../../domain/fantasy/squad-rules';
import { Position } from '../../core/models/models';
@Pipe({ name: 'positionLabel' })
export class PositionLabelPipe implements PipeTransform {
  transform(value: string): string {
    return POSITION_NAMES[value as Position] ?? value;
  }
}
