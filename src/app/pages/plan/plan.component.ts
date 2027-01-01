import { afterRenderEffect, ChangeDetectorRef, Component, computed, ElementRef, inject, linkedSignal, signal, viewChild, viewChildren, ViewContainerRef } from '@angular/core';
import { outputToObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { translate, TranslocoPipe } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideArrowRightLeft,
  lucidePencil,
  lucideCheck,
  lucideX,
  lucidePersonCycling,
  lucidePersonRunning,
  lucidePersonWalking,
  lucidePersonWalkingCane,
  lucideEye,
  lucideEyeOff,
  lucideMountain,
  lucideShip,
  lucideRoad,
  lucideRouteArrowRight,
  lucideUndo,
  lucideRedo,
  lucideCar,
  lucideInfo,
  lucideCircleQuestionMark,
  lucideTrash,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { BrnToggleGroupImports } from '@spartan-ng/brain/toggle-group';
import { HlmAlert, HlmAlertDescription } from '@spartan-ng/helm/alert';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmButtonGroup } from '@spartan-ng/helm/button-group';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmSlider } from '@spartan-ng/helm/slider';
import { HlmSwitch } from '@spartan-ng/helm/switch';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { LngLat } from 'maplibre-gl';
import { map, take } from 'rxjs';
import { planDistance } from '../../../shared/plan-metrics';
import { planSpeeds, ProfileSchema } from '../../../shared/schemas/planning.schema';
import type { PlannedActivity, PlannedActivityPlan } from '../../../shared/types/planning';
import { AppStore } from '../../app.store';
import { ActivityDurationPipe } from '../../pipes/activity-duration.pipe';
import { PlanDurationPipe } from '../../pipes/plan-duration.pipe';
import { SettingsService } from '../../services/settings.service';
import { ElevationProfileComponent } from '../../components/elevation-profile/elevation-profile.component';
import { HomePointMarkerComponent } from '../../components/home-point-marker/home-point-marker.component';
import { MapStyleControlComponent } from '../../components/map-style-control/map-style-control.component';
import { ProfileTooltipComponent } from '../../components/profile-tooltip/profile-tooltip.component';
import { driveToStart } from './drive-to-start';
import { planElevation, type PlanElevationPoint } from './map/plan-elevation';
import { planInteractions } from './map/plan-interactions';
import { PlanMap } from './map/plan-map';
import { RouteEditor } from './route-editor';
import { WaypointBadgeComponent } from './waypoint-badge/waypoint-badge.component';

@Component({
  selector: 'app-plan',
  providers: [
    provideIcons({
      lucideArrowRightLeft,
      lucidePencil,
      lucideCheck,
      lucideX,
      lucidePersonCycling,
      lucidePersonRunning,
      lucidePersonWalking,
      lucidePersonWalkingCane,
      lucideEye,
      lucideEyeOff,
      lucideMountain,
      lucideShip,
      lucideRoad,
      lucideRouteArrowRight,
      lucideUndo,
      lucideRedo,
      lucideTrash,
      lucideCar,
      lucideInfo,
      lucideCircleQuestionMark,
    }),
  ],
  imports: [
    HlmAlertDialogImports,
    HlmDialogImports,
    HlmInput,
    HlmTooltip,
    HlmAlert,
    HlmAlertDescription,
    HlmButtonGroup,
    BrnToggleGroupImports,
    ElevationProfileComponent,
    MapStyleControlComponent,
    ProfileTooltipComponent,
    HlmSlider,
    HlmSwitch,
    NgIcon,
    HlmButton,
    ActivityDurationPipe,
    PlanDurationPipe,
    TranslocoPipe,
    HomePointMarkerComponent,
    WaypointBadgeComponent,
  ],
  host: { 'data-testid': 'plan', class: 'relative isolate flex-1', '[attr.data-map-theme]': 'settings.mapTheme()' },
  templateUrl: './plan.component.html',
  styleUrl: './plan.component.css',
})
export class PlanComponent {
  protected readonly saved = signal<PlannedActivity | undefined>(inject(ActivatedRoute).snapshot.data['plannedActivity']);
  private readonly sidebar = viewChild.required<ElementRef<HTMLElement>>('sidebar');
  readonly #changes = inject(ChangeDetectorRef);
  protected readonly routeMap = signal<PlanMap | null>(null);
  protected readonly settings = inject(SettingsService);
  readonly #completedActivities = inject(AppStore).visibleCompletedActivities;
  private readonly markers = viewChildren<ElementRef<HTMLButtonElement>>('marker');
  private readonly popupHost = viewChild.required('popupHost', { read: ViewContainerRef });
  private readonly homeMarker = viewChild.required(HomePointMarkerComponent, { read: ElementRef<HTMLElement> });
  private readonly container = viewChild.required<ElementRef<HTMLDivElement>>('container');
  protected readonly profiles = ProfileSchema.options;
  protected readonly profileIcons = { asphalt: 'lucideRoad', cycleway: 'lucidePersonCycling', bicycle: 'lucideMountain', pedestrian: 'lucidePersonWalking' };
  readonly #location = inject(Router).currentNavigation()?.extras.info;
  readonly #start = this.#location instanceof LngLat ? this.#location : undefined;
  protected readonly editor = new RouteEditor(this.saved()?.plan, this.#start && { lon: this.#start.lng, lat: this.#start.lat });
  protected readonly points = this.editor.points;
  protected readonly segments = this.editor.segments;
  protected readonly busy = this.editor.busy;
  protected readonly roundTrip = this.editor.roundTrip;
  protected readonly closing = signal(false);
  protected readonly profile = this.editor.profile;
  protected readonly speedSteps = planSpeeds;
  protected readonly speedPosition = signal([planSpeeds.indexOf(this.saved()?.plan.speed ?? 18)]);
  protected readonly speed = computed(() => this.speedSteps[this.speedPosition()[0]]);
  protected readonly speedIcon = computed(() => {
    const speed = this.speed();
    if (speed < 3) return 'lucidePersonWalkingCane';
    if (speed < 7) return 'lucidePersonWalking';
    if (speed < 12) return 'lucidePersonRunning';
    return 'lucidePersonCycling';
  });
  protected readonly speedLabel = computed(() => this.speed().toLocaleString(this.settings.language()));
  protected readonly hasFerry = computed(() => this.segments().some((segment) => segment.ferryRanges?.length));
  protected readonly mixedProfiles = computed(() => this.segments().some((leg) => leg.profile !== this.profile()));
  protected readonly elevation = computed(() => planElevation(this.segments()));
  private readonly tooltip = viewChild.required(ProfileTooltipComponent, { read: ElementRef<HTMLElement> });
  protected readonly hoveredPoint = linkedSignal({ source: this.elevation, computation: (): PlanElevationPoint | null => null });
  protected readonly tooltipPoint = computed(() => {
    const point = this.hoveredPoint();
    return point && { ...point, elapsedTime: (point.distance * 3.6) / this.speed() };
  });
  protected readonly drive = driveToStart(this.points, this.saved);
  protected readonly showDrive = signal(true);
  protected readonly driveDistance = computed(() => {
    const drive = this.drive();
    if (!drive || typeof drive === 'string') return '';
    return drive.kilometers.toLocaleString(this.settings.language(), { maximumFractionDigits: 1 });
  });
  protected readonly routeHidden = linkedSignal({ source: this.points, computation: (): boolean => false });
  protected readonly meters = computed(() => planDistance(this.segments()));
  protected readonly distance = computed(() => (this.meters() / 1000).toLocaleString(this.settings.language(), { maximumFractionDigits: 2 }));

  private readonly renameInput = viewChild<ElementRef<HTMLInputElement>>('renameInput');

  protected readonly saveOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly plannedActivityName = signal('');
  protected readonly editingName = signal(false);

  private readonly leaveDialog = viewChild.required(HlmAlertDialog);

  protected readonly hasChanges = computed(() => {
    const plan = this.saved()?.plan;
    if (this.editingName() && this.plannedActivityName().trim() !== this.saved()?.name) return true;
    return (plan !== undefined && plan.speed !== this.speed()) || this.editor.hasChanges(plan);
  });

  protected readonly canSave = computed(() => this.hasChanges() && !!this.segments().length && !this.busy() && !this.saving() && !this.editingName());

  constructor() {
    afterRenderEffect(() => this.renameInput()?.nativeElement.select());
    const initial = this.saved()?.plan;

    const home = this.settings.homePoint();
    const center = this.#start ?? (home ? new LngLat(home.lon, home.lat) : undefined);
    afterRenderEffect((cleanup) => {
      const map = new PlanMap(
        this.container().nativeElement,
        this.tooltip().nativeElement,
        planInteractions(this.popupHost(), this.editor, this.speed),
        home ? { point: home, element: this.homeMarker().nativeElement } : undefined,
      );
      const sidebarWidth = this.sidebar().nativeElement.offsetWidth;
      if (initial) map.fitPlan(initial, sidebarWidth);
      else if (center) map.focusStart(center, sidebarWidth);
      this.routeMap.set(map);
      cleanup(() => map.destroy());
    });
    afterRenderEffect(() => {
      const point = this.hoveredPoint();
      if (point) this.routeMap()?.setProfilePosition(point.position);
    });
    afterRenderEffect(() => {
      const drive = this.drive();
      this.routeMap()?.setDrive(this.showDrive() && typeof drive !== 'string' ? drive : null);
    });
    afterRenderEffect(() => this.routeMap()?.setCompletedActivities(this.#completedActivities()));
    afterRenderEffect(() => this.routeMap()?.setActivitiesVisible(this.settings.showPlanActivities()));
    afterRenderEffect(() => this.routeMap()?.setLocked(this.busy()));
    afterRenderEffect(() => this.routeMap()?.setRouteHidden(this.routeHidden()));
    afterRenderEffect(() => this.routeMap()?.setDesign(this.settings.mapDesign(5)));
    afterRenderEffect(() =>
      this.routeMap()?.draw(
        this.points(),
        this.segments(),
        this.markers().map((marker) => marker.nativeElement),
      ),
    );
  }

  protected async toggleRoundTrip(enabled: boolean) {
    this.closing.set(enabled);
    try {
      const request = this.editor.toggleRoundTrip(enabled);
      // Propagate the pending state to both switch layers even if IPC fails immediately.
      this.#changes.detectChanges();
      await request;
    } finally {
      this.closing.set(false);
    }
  }

  canLeave() {
    if (this.saving()) return false;
    if (!this.hasChanges()) return true;
    const dialog = this.leaveDialog();
    dialog.open();
    return outputToObservable(dialog.closed).pipe(
      take(1),
      map((confirmed) => confirmed === true),
    );
  }

  protected openGoogleDirections() {
    const home = this.settings.homePoint();
    const start = this.points()[0];
    if (home && start) void window.desktopApi.openGoogleDirections(home, start);
  }

  protected startRename(name: string) {
    this.plannedActivityName.set(name);
    this.editingName.set(true);
  }

  protected renamePlannedActivity() {
    const saved = this.saved();
    const name = this.plannedActivityName().trim();
    if (!saved || !name || this.saving()) return;
    if (name === saved.name) {
      this.editingName.set(false);
      return;
    }
    // Keep unsaved route edits separate from the rename.
    return this.persistPlannedActivity(async () => {
      await window.desktopApi.planning.rename(saved.id, name);
      return { ...saved, name };
    });
  }

  protected requestSave() {
    if (this.saved()) {
      void this.savePlannedActivity();
      return;
    }
    const location = this.routeMap()?.places.nameOf(this.points()[0]);
    this.plannedActivityName.set(location ? translate('plan.suggestedName', { location }) : '');
    this.saveOpen.set(true);
  }

  protected savePlannedActivity() {
    const name = this.saved()?.name ?? this.plannedActivityName().trim();
    if (!name || !this.canSave()) return;
    const points = this.points();
    const plan: PlannedActivityPlan = {
      points,
      segments: this.segments(),
      profile: this.profile(),
      speed: this.speed(),
      locationName: this.routeMap()?.places.nameOf(points[0]),
    };
    return this.persistPlannedActivity(async () => {
      const id = await window.desktopApi.planning.save(name, plan, this.saved()?.id);
      return { id, name, plan };
    });
  }

  private async persistPlannedActivity(save: () => Promise<PlannedActivity>) {
    this.saving.set(true);
    try {
      this.saved.set(await save());
      this.editingName.set(false);
      this.saveOpen.set(false);
      toast.success(translate('plan.saved'));
    } catch {
      toast.error(translate('plan.saveFailed'));
    } finally {
      this.saving.set(false);
    }
  }
}
