import type { GameDef } from './kit';
import { fractionWall, storyTime } from './stories';
import { BONUS_DEFS } from './bonus';
import { decimalDock, fractionLab } from './grade5';
import { letterSounds, readMatch, sightPop } from './reading';
import { animalCounter, bubbleNumbers, fruitBasket, numberTrain } from './forest';
import { fruitAddition, numberBridge } from './village';
import { balloonPop, candyTakeaway } from './mountain';
import { bakery, missingNumber, numberDetective, rabbitRun, rescue, rocketAddition } from './core2';
import { alienMultiplication, candySharing, pizzaParty, robotFactory, spaceTables, starGroups } from './space';
import { mirrorMagic, patternPainter, shapeBuilder, shapeDetective } from './shapes';
import { changeMaker, clockAdventure, dayPlanner, fillItUp, mathMaze, measuringMission, numberSudoku, supermarket, treasureLogic } from './world2';

export const GAME_DEFS: Record<string, GameDef> = Object.fromEntries(
  [
    animalCounter, fruitBasket, numberTrain, bubbleNumbers, missingNumber, numberDetective,
    fruitAddition, numberBridge, rocketAddition, bakery,
    balloonPop, candyTakeaway, rabbitRun, rescue,
    starGroups, alienMultiplication, spaceTables, robotFactory,
    candySharing, pizzaParty,
    shapeBuilder, shapeDetective, mirrorMagic, patternPainter,
    measuringMission, fillItUp,
    clockAdventure, dayPlanner,
    supermarket, changeMaker,
    mathMaze, numberSudoku, treasureLogic,
    fractionWall, storyTime,
    fractionLab, decimalDock,
    letterSounds, readMatch, sightPop,
    ...BONUS_DEFS,
  ].map((g) => [g.id, g]),
);
