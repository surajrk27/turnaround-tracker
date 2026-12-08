# Turnaround Tracker

A React app for a ramp coordinator who needs to keep aircraft moving between
landing and departure. It shows which ground tasks are complete, what is
blocking the next task, and how much time is left before the scheduled departure.

## The problem it solves

A turnaround has several jobs: unloading bags, refuelling, cleaning, catering,
boarding and more. Some can happen at the same time; others must wait for an
earlier job to finish. When one task slips, the coordinator needs to know
whether the flight still has enough buffer and which task deserves attention.

This demo models those dependencies, estimates task finish times, and highlights
the tasks on the critical path.

## Run locally

Node 18 or newer is recommended.

```bash
npm install
npm run dev
npm test
npm run build
```

Useful demo states:

- `/?fail` shows the load error state. Remove the flag and choose **Try again**.
- `/?empty` shows the empty state.

The sample flights are generated relative to the current time, so the board
looks active whenever you open it.

## Project structure

```text
src/
  components/   Screen sections and reusable UI
  data/         Sample records and mock API
  domain/       Scheduling, filtering and sorting rules
  hooks/        Small React hooks
  lib/          Formatting helpers
  state/        Reducer and context provider
  test/         Test data and setup
```

The main idea is to keep scheduling rules out of React components. The domain
functions take plain data and return plain data, which makes them straightforward
to test. Components focus on displaying that result and handling user actions.

## How the app works

**Loading data.** The provider gets the turnaround records from a small mock API.
It checks that task dependencies are valid before putting the data on screen. If
a task refers to a missing task or the dependency chain contains a cycle, the
app shows the normal error state rather than crashing while rendering.

**Updating tasks.** A reducer handles the three actions: start a task, complete a
task, and report a delay. It also checks the rules. A task can only start when
its dependencies are done, only a running task can be completed, and reported
delays must be positive whole numbers. Each accepted action adds an activity-log
entry. The previous state is not mutated.

**Estimating the schedule.** The scheduling function first orders tasks by their
dependencies. It makes a forward pass to estimate when tasks can start and finish,
then a backward pass to calculate how much each task can slip. The tasks with the
least remaining slack are marked as critical. The current time updates every ten
seconds, so estimates can change even when nobody interacts with the page.

**Choosing a flight.** The gate board can be searched and filtered by status.
Selecting a flight opens its task list, timeline and activity log. On smaller
screens, the detail view replaces the list; Back returns focus to the flight card.

## A few implementation choices

- **`useReducer` for task updates.** The state changes follow a small set of
  predictable actions, so a reducer keeps the rules in one place.
- **Context for sharing state.** The app has one workspace and a small dataset.
  Context is enough; adding Redux or another state library would not help much.
- **Derived schedule data.** The app stores task records, not a second copy of
  calculated statuses and timings. This avoids having to keep two versions in sync.
- **A clock passed into the scheduling function.** The calculation accepts `now`
  as an argument, which makes time-based tests predictable.
- **Simple memoization.** Filtering the visible list is memoized in the workspace.
  The schedule itself is small enough to calculate directly, so the provider does
  not add memoization around every value and callback.
- **A hand-built timeline.** There is one timeline, so a few positioned elements
  are simpler than adding a chart dependency. The task table provides the same
  information in an accessible format.
- **Vitest and Testing Library.** The tests cover schedule calculations, reducer
  rules, filters and an important user flow.

## Accessibility details

- Controls use native buttons and form inputs with labels.
- Status includes text and a symbol, not colour alone.
- The task table is available to screen readers; the visual timeline is hidden
  from assistive technology to avoid repeating the same information.
- Form errors and loading/result updates are announced to assistive technology.
- Keyboard focus is visible, and the detail view returns focus to its flight card.
- Reduced-motion preferences are respected.

## Scope and assumptions

This is a focused demo, not a live airline operations system. Durations are fixed,
reported delays add minutes, and the sample data is illustrative. It does not model
shared crews or equipment across gates, live operational feeds, persistence, or
multiple coordinators editing at once. A real deployment would need those pieces,
plus stronger validation and operational review of the scheduling assumptions.

## What I would add next

1. Persist updates and receive live changes from an API.
2. Model shared resources such as fuel trucks and ground crews.
3. Add an error boundary for unexpected UI errors.
4. Add end-to-end tests and automated accessibility checks.
5. Let operations teams configure the at-risk buffer.
