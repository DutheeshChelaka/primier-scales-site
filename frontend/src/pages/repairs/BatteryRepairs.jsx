import React from "react";
import RepairsPage from "./RepairsPage";
export default function BatteryRepairs() {
  // show battery jobs across statuses (you can pick a default status if you want)
  return <RepairsPage title="Battery Jobs" status="all" service="battery" />;
}
