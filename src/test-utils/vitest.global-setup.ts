import { startTestPostgres, stopTestPostgres } from "./test-postgres-lifecycle";

export function setup() {
  startTestPostgres();
}

export function teardown() {
  stopTestPostgres();
}
