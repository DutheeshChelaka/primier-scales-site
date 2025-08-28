// src/pages/customers/FindCustomer.jsx
import React from "react";
import RepairsPage from "../repairs/RepairsPage";
export default function FindCustomer() {
  return (
    <RepairsPage
      title="Find Customer / All Repairs"
      status="all"
      showNewButton={true}
      initialQuery=""
    />
  );
}
