import { Component, input } from '@angular/core';
import { Club } from '../../../../core/models/models';

@Component({
  selector: 'app-club-colours',
  templateUrl: './club-colours.html',
  styleUrl: './club-colours.css',
})
export class ClubColours {
  readonly club = input.required<Club>();
}
