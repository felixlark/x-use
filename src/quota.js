import { XUseError } from "./errors.js";

const WINDOW_UNITS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

function numberValue(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function nonNegativeInteger(value) {
  const parsed = numberValue(value);
  return parsed !== undefined && parsed >= 0 ? Math.floor(parsed) : undefined;
}

function positiveInteger(value) {
  const parsed = nonNegativeInteger(value);
  return parsed > 0 ? parsed : undefined;
}

function stringValue(value) {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
}

function problemCandidates(body) {
  if (!body || typeof body !== "object") {
    return [];
  }
  return [
    body,
    body.error,
    ...(Array.isArray(body.errors) ? body.errors : []),
  ].filter((item) => item && typeof item === "object");
}

function resetAtMs(value) {
  const numeric = numberValue(value);
  if (numeric !== undefined) {
    return numeric > 1e12 ? numeric : numeric * 1000;
  }
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function windowMs(value) {
  const label = stringValue(value)?.toLowerCase();
  const match = label?.match(/^(\d+(?:\.\d+)?)(s|m|h|d)$/);
  if (!match) {
    return undefined;
  }
  return Number(match[1]) * WINDOW_UNITS[match[2]];
}

function isRateLimited(problem) {
  const status = numberValue(problem.status) ?? numberValue(problem.http_status);
  const text = [
    problem.title,
    problem.detail,
    problem.message,
    problem.reason,
    problem.type,
  ].filter((item) => typeof item === "string").join("\n").toLowerCase();
  return status === 429 || /too many requests|rate[- ]limit|usage[- ]cap/.test(text);
}

export function parseRateLimit(body, { now = Date.now() } = {}) {
  const problem = problemCandidates(body).find((item) => isRateLimited(item));
  if (!problem) {
    return undefined;
  }

  const retryAfterSeconds = nonNegativeInteger(problem.retry_after);
  const parsedResetAt = resetAtMs(problem.reset ?? problem.reset_at ?? problem.resetAt);
  const retryResetAt = retryAfterSeconds !== undefined ? now + retryAfterSeconds * 1000 : undefined;
  const resetAt = parsedResetAt !== undefined && retryResetAt !== undefined
    ? Math.max(parsedResetAt, retryResetAt)
    : parsedResetAt ?? retryResetAt;
  const parsedWindowMs = windowMs(problem.limit_window);
  const limit = positiveInteger(problem.limit);
  const remaining = nonNegativeInteger(problem.remaining);
  const retryAfter = retryAfterSeconds
    ?? (resetAt !== undefined ? Math.max(0, Math.ceil((resetAt - now) / 1000)) : undefined);

  return {
    tool: null,
    limit: limit ?? null,
    limit_scope: stringValue(problem.limit_scope) ?? null,
    limit_window: stringValue(problem.limit_window) ?? null,
    remaining: remaining ?? null,
    reset_at: resetAt !== undefined ? new Date(resetAt).toISOString() : null,
    retry_after_seconds: retryAfter ?? null,
    resetAtMs: resetAt,
    windowMs: parsedWindowMs,
    request_sent: true,
  };
}

export function publicRateLimit(rateLimit) {
  if (!rateLimit) {
    return null;
  }
  return {
    tool: rateLimit.tool ?? null,
    limit: rateLimit.limit ?? null,
    limit_scope: rateLimit.limit_scope ?? null,
    limit_window: rateLimit.limit_window ?? null,
    remaining: rateLimit.remaining ?? null,
    reset_at: rateLimit.reset_at ?? null,
    retry_after_seconds: rateLimit.retry_after_seconds ?? null,
    request_sent: rateLimit.request_sent ?? null,
  };
}

function blockedError(state, source, now) {
  const resetAt = state.resetAtMs;
  const retryAfterSeconds = resetAt !== undefined
    ? Math.max(0, Math.ceil((resetAt - now) / 1000))
    : null;
  const rateLimit = {
    tool: state.tool,
    limit: state.limit,
    limit_scope: state.limitScope,
    limit_window: state.limitWindow,
    remaining: 0,
      reset_at: resetAt !== undefined ? new Date(resetAt).toISOString() : null,
    retry_after_seconds: retryAfterSeconds,
    request_sent: false,
  };
  const resetText = rateLimit.reset_at ?? "the upstream reset";
  return new XUseError(
    "rate_limited",
    `${state.tool} is rate limited until ${resetText}; the client did not send another upstream request.`,
    {
      details: {
        request_sent: false,
        rate_limit_source: source,
      },
      rateLimit,
      retryable: true,
    },
  );
}

export class XMcpQuotaBudget {
  constructor({ now = Date.now } = {}) {
    this.now = now;
    this.tools = new Map();
  }

  reserve(tool) {
    const state = this.tools.get(tool);
    if (!state) {
      return { tool, generation: null, counted: false };
    }
    const now = this.now();
    this.#advance(state, now);

    if (state.resetAtMs !== undefined && now < state.resetAtMs) {
      throw blockedError(state, "upstream_429", now);
    }
    if (
      state.limit !== null
      && state.windowEndsAt !== undefined
      && state.used >= state.limit
      && now < state.windowEndsAt
    ) {
      state.resetAtMs = state.windowEndsAt;
      state.remaining = 0;
      throw blockedError(state, "client_budget", now);
    }
    state.used += 1;
    if (state.limit !== null) {
      state.remaining = Math.max(state.limit - state.used, 0);
    }
    return { tool, generation: state.generation, counted: true };
  }

  completeSuccess(reservation) {
    const state = this.tools.get(reservation?.tool);
    if (!state) {
      return;
    }
    this.#advance(state, this.now());
    if (reservation.generation !== state.generation) {
      return;
    }
    state.resetAtMs = undefined;
  }

  cancel(reservation) {
    const state = this.tools.get(reservation?.tool);
    if (!state || !reservation.counted) {
      return;
    }
    this.#advance(state, this.now());
    if (reservation.generation !== state.generation) {
      return;
    }
    state.used = Math.max(state.used - 1, 0);
    if (state.limit !== null) {
      state.remaining = Math.max(state.limit - state.used, 0);
    }
  }

  recordRateLimit(tool, rateLimit, reservation) {
    const state = this.tools.get(tool) ?? {
      tool,
      limit: null,
      limitScope: null,
      limitWindow: null,
      remaining: null,
      used: 0,
      generation: 0,
      resetAtMs: undefined,
      windowEndsAt: undefined,
      windowMs: undefined,
    };
    state.generation += 1;
    state.limit = rateLimit.limit ?? state.limit;
    state.limitScope = rateLimit.limit_scope ?? state.limitScope;
    state.limitWindow = rateLimit.limit_window ?? state.limitWindow;
    state.windowMs = rateLimit.windowMs ?? state.windowMs;

    const now = this.now();
    const retryResetAt = rateLimit.retry_after_seconds !== null
      ? now + rateLimit.retry_after_seconds * 1000
      : undefined;
    const currentResetAt = Math.max(
      rateLimit.resetAtMs ?? 0,
      retryResetAt ?? 0,
    );
    const currentReset = Number.isFinite(currentResetAt) && currentResetAt > 0
      ? currentResetAt
      : undefined;

    const resetAt = rateLimit.resetAtMs;
    const reservationIsCurrent = reservation === undefined
      || reservation.counted === false
      || reservation.generation === state.generation;
    if (currentReset !== undefined && reservationIsCurrent && currentReset > now) {
      state.remaining = 0;
      state.resetAtMs = Math.max(
        currentReset,
        state.resetAtMs ?? 0,
        state.windowEndsAt ?? 0,
      );
      state.windowEndsAt = state.resetAtMs;
      if (state.limit !== null) {
        state.used = state.limit;
      }
    }
    this.tools.set(tool, state);
  }

  snapshot() {
    const now = this.now();
    const tracked = [];
    for (const state of this.tools.values()) {
      this.#advance(state, now);
      const resetAt = state.resetAtMs ?? state.windowEndsAt;
      const budgetBlocked = state.limit !== null
        && state.windowEndsAt !== undefined
        && state.used >= state.limit
        && now < state.windowEndsAt;
      tracked.push({
        tool: state.tool,
        limit: state.limit,
        limit_scope: state.limitScope,
        limit_window: state.limitWindow,
        remaining: state.remaining,
        used: state.limit === null ? null : state.used,
        blocked: (state.resetAtMs !== undefined && now < state.resetAtMs) || budgetBlocked,
        reset_at: resetAt !== undefined ? new Date(resetAt).toISOString() : null,
        retry_after_seconds: resetAt !== undefined
          ? Math.max(0, Math.ceil((resetAt - now) / 1000))
          : null,
      });
    }
    return { tracked_tools: tracked };
  }

  #advance(state, now) {
    if (state.windowEndsAt === undefined || now < state.windowEndsAt) {
      return;
    }
    if (state.windowMs !== undefined) {
      const periods = Math.floor((now - state.windowEndsAt) / state.windowMs) + 1;
      state.windowEndsAt += periods * state.windowMs;
    } else {
      state.windowEndsAt = undefined;
    }
    state.generation += 1;
    state.used = 0;
    state.remaining = state.limit;
    state.resetAtMs = undefined;
  }
}
