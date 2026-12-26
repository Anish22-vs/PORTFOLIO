const options = document.querySelectorAll('.choices button');
const image = document.querySelector('#preview img');
for (const option of options) {
  option.addEventListener('click', () => {
    const {id, desc} = option.dataset;
    for (const item of options) item.setAttribute('aria-pressed', String(item === option));
    image.src = '../assets/cardio/' + id + '.png';
    image.alt = 'Open the synthetic ' + id + ' demo. ' + desc;
    document.querySelector('#reading').textContent = desc;
    for (const link of document.querySelectorAll('#launch, #preview')) {
      link.href = 'cardioedge-demo.html?scenario=' + id;
    }
  });
}
