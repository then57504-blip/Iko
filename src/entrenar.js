export function entrenar(red, datos, epocas = 5000, alReportar = null) {
  for (let e = 0; e < epocas; e++) {
    datos.sort(() => Math.random() - 0.5);
    let error = 0;
    for (const { entrada, objetivo } of datos) {
      error += red.entrenarUno(entrada, objetivo);
    }
    if (alReportar && e % 500 === 0) {
      alReportar(e, error / datos.length);
    }
  }
}
