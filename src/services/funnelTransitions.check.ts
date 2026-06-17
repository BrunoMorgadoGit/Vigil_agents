import { FunnelService } from "./FunnelService";

const results = FunnelService.assertRequiredDemoTransitions();

for (const result of results) {
  console.log(`${result.from} -> ${result.to}: ${result.valid ? "valid" : "invalid"}`);
}

console.log(`Validated ${results.length} required funnel transitions.`);
