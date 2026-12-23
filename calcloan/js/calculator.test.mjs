import test from 'node:test';
import assert from 'node:assert/strict';
import calculator from './calculator.js';

const { buildLoanSchedule, buildQinganRates, createScenario, monthlyPayment } = calculator;
const near = (actual, expected, tolerance = 0.01) => {
    assert.ok(Math.abs(actual - expected) < tolerance, `${actual} 應接近 ${expected}`);
};
const qingan = { limit: 10_000_000, introRate: 1.9, finalRate: 2.4, years: 40, grace: 5 };
const standard = { rate: 2.5, years: 30, grace: 0 };
const scenario = (overrides = {}) => createScenario({
    id: '1', name: '測試', housePrice: 12_500_000, ltv: 0.8, qingan: { ...qingan, ...overrides }, standard
});

test('新青安逐年利率序列符合退場時程', () => {
    assert.deepEqual(buildQinganRates(1.9, 2.4), [1.9, 1.9, 1.9, 2.025, 2.15, 2.275, 2.4]);
});

test('過渡期利率不超過完全退場後利率', () => {
    assert.deepEqual(buildQinganRates(1.9, 2.1), [1.9, 1.9, 1.9, 2.025, 2.1, 2.1, 2.1]);
});

test('寬限期內只繳當年度利率的利息，本金不減少', () => {
    const loan = buildLoanSchedule(10_000_000, buildQinganRates(1.9, 2.4), 40, 5);
    [1.9, 1.9, 1.9, 2.025, 2.15].forEach((rate, year) => {
        for (let month = year * 12; month < (year + 1) * 12; month += 1) {
            near(loan.schedule[month], 10_000_000 * rate / 100 / 12);
            assert.equal(loan.balanceSchedule[month], 10_000_000);
        }
    });
});

test('利率改變時以剩餘本金與剩餘期數重算月付，期末還清', () => {
    const loan = buildLoanSchedule(10_000_000, buildQinganRates(1.9, 2.4), 40, 5);
    near(loan.schedule[60], monthlyPayment(10_000_000, 2.275, 420));
    near(loan.schedule[71], loan.schedule[60]);
    near(loan.schedule[72], monthlyPayment(loan.balanceSchedule[71], 2.4, 408));
    near(loan.schedule[479], loan.schedule[72]);
    near(loan.balanceSchedule[479], 0);
    near(loan.schedule.reduce((sum, value) => sum + value, 0) - loan.totalInterest, 10_000_000);
});

test('沒有寬限期時，第 4 至 7 年每年重算月付', () => {
    const loan = buildLoanSchedule(10_000_000, buildQinganRates(1.9, 2.4), 40, 0);
    near(loan.schedule[35], loan.schedule[0]);
    [36, 48, 60, 72].forEach((month) => assert.ok(loan.schedule[month] > loan.schedule[month - 1]));
    near(loan.balanceSchedule[479], 0);
});

test('一般房貸單一利率維持固定月付', () => {
    const loan = buildLoanSchedule(2_000_000, 2.5, 30, 2);
    near(loan.schedule[0], 2_000_000 * 2.5 / 100 / 12);
    for (let month = 24; month < 360; month += 1) {
        near(loan.schedule[month], monthlyPayment(2_000_000, 2.5, 336));
    }
    near(loan.balanceSchedule[359], 0);
});

test('方案結果提供第 1–3 年與完全退場後月付', () => {
    const [loan] = scenario().loans;
    assert.equal(loan.name, '新青安');
    near(loan.qinganPayments.introStart, 15_833.33);
    near(loan.qinganPayments.introEnd, 15_833.33);
    near(loan.qinganPayments.final, loan.schedule[72]);
});

test('寬限期在前 3 年內結束時，區分寬限期內外的月付', () => {
    const { introStart, introEnd } = scenario({ grace: 1 }).loans[0].qinganPayments;
    near(introStart, 15_833.33);
    near(introEnd, monthlyPayment(10_000_000, 1.9, 468));
});

test('貸款未滿 7 年時沒有完全退場後月付', () => {
    assert.equal(scenario({ years: 6, grace: 0 }).loans[0].qinganPayments.final, null);
});
