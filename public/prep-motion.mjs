const jobs = new Set();
let frame = 0;

export function queuePrepFrame(callback) {
  jobs.add(callback);
  if(!frame)frame=requestAnimationFrame(run);
}

export function cancelPrepFrame(callback) {
  jobs.delete(callback);
  if(!jobs.size && frame){cancelAnimationFrame(frame);frame=0;}
}

function run(now) {
  frame=0;
  const current=[...jobs];
  jobs.clear();
  for(const callback of current)callback(now);
}

