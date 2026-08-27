import Cloud from "../common/Cloud";
import AirplaneDecoration from "../common/AirplaneDecoration";
import { formatWon } from "../../data/mockData";

function ExpenseSummary({ total }) {
  return (
    <section className="expense-summary card">
      <AirplaneDecoration className="expense-summary-flightpath" />
      <Cloud tone="white" className="expense-cloud-1" />
      <Cloud tone="sky" className="expense-cloud-2" />
      <p className="expense-summary-label">총 예상 비용</p>
      <p className="expense-summary-amount">{formatWon(total)}</p>
    </section>
  );
}

export default ExpenseSummary;
