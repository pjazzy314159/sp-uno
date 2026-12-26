import type { StageNote, TuningId } from "./types.ts"

export type GuitarSetup = {
  tuningId: TuningId
  capo: number
}

export type SetupMachine = {
  applied: GuitarSetup
  desired: GuitarSetup
  notes: StageNote[]
  requestId: number
  pending: boolean
  error: string | null
}

export function createSetupMachine(
  setup: GuitarSetup,
  notes: StageNote[],
): SetupMachine {
  return {
    applied: setup,
    desired: setup,
    notes,
    requestId: 0,
    pending: false,
    error: null,
  }
}

export function selectDesired(
  state: SetupMachine,
  desired: GuitarSetup,
): SetupMachine {
  return {
    ...state,
    desired,
    pending: true,
    error: null,
  }
}

export function beginSetupRequest(state: SetupMachine): {
  state: SetupMachine
  requestId: number
  setup: GuitarSetup
} {
  const requestId = state.requestId + 1
  return {
    requestId,
    setup: state.desired,
    state: {
      ...state,
      requestId,
      pending: true,
      error: null,
    },
  }
}

export function applySetupSuccess(
  state: SetupMachine,
  requestId: number,
  setup: GuitarSetup,
  notes: StageNote[],
): SetupMachine {
  if (requestId !== state.requestId) {
    return state
  }
  if (setup.tuningId !== state.desired.tuningId || setup.capo !== state.desired.capo) {
    return state
  }
  return {
    ...state,
    applied: setup,
    desired: setup,
    notes,
    pending: false,
    error: null,
  }
}

export function applySetupFailure(
  state: SetupMachine,
  requestId: number,
  error: string,
): SetupMachine {
  if (requestId !== state.requestId) {
    return state
  }
  return {
    ...state,
    desired: state.applied,
    pending: false,
    error,
  }
}
