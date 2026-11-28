import * as d3 from "d3";

const moves = {
  disco: [
    "dip on the left foot, right hand at the hip",
    "rise and point the right hand diagonally up",
    "dip on the right foot, left hand at the hip",
    "rise and point the left hand diagonally up",
  ],
  hiphop: [
    "bounce low on the left foot",
    "step right and swing the elbows across the chest",
    "bounce low on the right foot",
    "step left and swing the elbows back",
  ],
  house: [
    "sink the chest and bend both knees",
    "roll the chest up while stepping left",
    "cross the right foot behind and reach forward",
    "uncross with a light hop and open both arms",
  ],
  robot: [
    "bend both elbows into right angles",
    "extend the right forearm sideways",
    "snap the forearm back and tilt the shoulders",
    "extend the left forearm sideways",
  ],
  shuffle: [
    "swivel both heels out with bent knees",
    "slide the left foot back as the right knee lifts",
    "switch feet and pump the opposite elbow",
    "tap the toe forward and open the shoulders",
  ],
  silly: [
    "lift the right knee and swing the left elbow",
    "land in a springy crouch",
    "lift the left knee and swing the right elbow",
    "land and wind up for the first beat",
  ],
  spin: [
    "pivot on one foot to face right in profile, arms rounding inward",
    "continue the spin until the back faces the camera",
    "keep rotating in the same direction to face left in profile",
    "complete the full turn facing front and open both arms to stop",
  ],
  splits: [
    "step into a wide stance and bend the knees",
    "slide both heels outward, lowering the hips with hands braced on the floor",
    "hold a full side split with both legs straight to either side and torso upright",
    "press the hands down and draw both feet inward to a low crouch",
  ],
  swing: [
    "rock back on one heel with arms low",
    "rebound onto the front foot with elbows wide",
    "kick left across the body",
    "draw the foot in and sweep both hands right",
  ],
  twirl: [
    "wind both arms across the waist",
    "pivot a quarter turn and lift one arm",
    "unwind to face front with arms outstretched",
    "settle into a side lunge and lower the arms",
  ],
} as const;

export function planDance() {
  const categories = Object.keys(moves) as (keyof typeof moves)[];
  const shuffled = d3.shuffler(d3.randomLcg())(categories);
  return d3.merge<string>(
    shuffled.slice(0, 4).map((category) => moves[category]),
  );
}
