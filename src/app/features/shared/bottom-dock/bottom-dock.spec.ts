import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BottomDock } from './bottom-dock';

describe('BottomDock', () => {
  let component: BottomDock;
  let fixture: ComponentFixture<BottomDock>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BottomDock]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BottomDock);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
