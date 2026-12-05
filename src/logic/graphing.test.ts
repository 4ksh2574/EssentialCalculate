import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGraphModel } from './graphing';

test('graphing model plots 1D quadratic with all solved root markers', () => {
  const m = buildGraphModel(['x', '^', '2', '-', '5', '×', 'x', '+', '6', '=', '0'], 'DEG');
  assert.ok(m);
  assert.equal(m.plottable, true);
  assert.equal(m.solveSummary, 'x = 2, 3');
  assert.equal(m.series2Label, undefined); // RHS is 0
  assert.deepEqual(
    m.markers.map((mk) => [mk.x, mk.y]),
    [
      [2, 0],
      [3, 0],
    ],
  );
  assert.ok(m.points.length >= 90);
});

test('graphing model plots non-zero RHS line and intersection marker', () => {
  const m = buildGraphModel(['2', '×', 'x', '+', '4', '=', '10'], 'DEG');
  assert.ok(m);
  assert.equal(m.series2Label, '10');
  assert.equal(m.solveSummary, 'x = 3');
  assert.deepEqual(
    m.markers.map((mk) => [mk.x, mk.y]),
    [[3, 10]],
  );
});

test('graphing model updates dynamically when cycling solved variable on 2-var equation', () => {
  const tokens = ['2', '×', 'x', '+', 'y', '=', '10'];
  const forY = buildGraphModel(tokens, 'DEG', 'y');
  assert.ok(forY);
  assert.equal(forY.xLabel, 'x');
  assert.equal(forY.yLabel, 'y');
  assert.equal(forY.solveSummary, 'y = 10 - 2x');

  const forX = buildGraphModel(tokens, 'DEG', 'x');
  assert.ok(forX);
  assert.equal(forX.xLabel, 'y');
  assert.equal(forX.yLabel, 'x');
  assert.equal(forX.solveSummary, 'x = (10 - y) ÷ 2');
});

test('graphing model plots 2x2 linear and nonlinear systems with intersection markers', () => {
  const lin = buildGraphModel(['x', '+', 'y', '=', '10', ',', 'x', '-', 'y', '=', '2'], 'DEG');
  assert.ok(lin);
  assert.equal(lin.plottable, true);
  assert.ok(lin.series2Label);
  assert.deepEqual(
    lin.markers.map((mk) => [mk.x, mk.y]),
    [[6, 4]],
  );

  const nonlin = buildGraphModel(['x', '+', 'y', '=', '5', ',', 'x', '×', 'y', '=', '6'], 'DEG');
  assert.ok(nonlin);
  assert.deepEqual(
    nonlin.markers.map((mk) => [mk.x, mk.y]),
    [
      [2, 3],
      [3, 2],
    ],
  );
});

test('graphing model returns null for pure numeric expressions', () => {
  assert.equal(buildGraphModel(['2', '+', '3'], 'DEG'), null);
});
