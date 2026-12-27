// Metres across open ground and seconds of company on a walk.
export const signalRange = grade => grade === 1 ? 18 : grade === 2 ? 32 : 0
export const signalTime = grade => grade === 1 ? 30 : grade === 2 ? 60 : 0
export const signalGrade = sign => sign === 'callone' ? 1 : sign === 'calltwo' ? 2 : 0
