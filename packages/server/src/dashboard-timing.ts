/** Request-local diagnostics; only the cheap response header is retained. */
export class DashboardServerTiming {
  private readonly startedAt = performance.now();
  private readonly phases = new Map<string, number>();

  measure<T>(name: string, read: () => T): T {
    const startedAt = performance.now();
    const finish = () => this.phases.set(name, (this.phases.get(name) ?? 0) + performance.now() - startedAt);
    try {
      const result = read();
      if (result instanceof Promise) return result.finally(finish) as T;
      finish();
      return result;
    } catch (error) {
      finish();
      throw error;
    }
  }

  header(): string {
    return [...this.phases, ["total", performance.now() - this.startedAt] as const]
      .map(([name, duration]) => `${name};dur=${duration.toFixed(2)}`).join(", ");
  }
}
