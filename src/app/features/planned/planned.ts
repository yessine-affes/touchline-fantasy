import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
@Component({
  selector: 'app-planned',
  imports: [RouterLink],
  templateUrl: './planned.html',
})
export class Planned {
  readonly feature = inject(ActivatedRoute).snapshot.data['feature'];
}
