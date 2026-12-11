// Cuestionario: una sola respuesta por pregunta, puntuación y reinicio.
const questions = [
    {
        question: '¿Cuál es el objetivo principal de la pasteurización?',
        answers: [
            'Cambiar el color de la leche',
            'Reducir microorganismos que pueden causar enfermedades o deterioro',
            'Congelar completamente la leche',
            'Eliminar todos los nutrientes'
        ],
        correct: 1,
        explanation: 'La pasteurización utiliza calor para reducir microorganismos perjudiciales.'
    },
    {
        question: '¿Qué temperatura y tiempo se utilizaron en nuestro experimento?',
        answers: [
            '72 °C durante 15 segundos',
            '100 °C durante 10 minutos',
            '63 °C durante 30 minutos',
            '40 °C durante 5 minutos'
        ],
        correct: 2,
        explanation: 'Se utilizaron 63 °C durante 30 minutos, siguiendo el método VAT.'
    },
    {
        question: '¿Por qué se enfría la leche después de calentarla?',
        answers: [
            'Para acelerar el crecimiento de microorganismos',
            'Para cambiarla de color',
            'Para aumentar su temperatura',
            'Para disminuir la velocidad de crecimiento de microorganismos'
        ],
        correct: 3,
        explanation: 'La refrigeración ayuda a retrasar el crecimiento de microorganismos que pueden permanecer.'
    },
    {
        question: '¿Qué ocurrió con la leche después del proceso?',
        answers: [
            'Se observó una capa superficial o nata',
            'Se convirtió en agua',
            'Perdió completamente su color',
            'Se congeló durante el calentamiento'
        ],
        correct: 0,
        explanation: 'Se observó una capa superficial de color beige o amarillento, conocida como nata.'
    }
];

let currentQuestion = 0, score = 0, answered = false, finished = false;
const questionTitle = document.querySelector('#questionText');
const answerList = document.querySelector('#answerList');
const feedback = document.querySelector('#feedback');
const questionCounter = document.querySelector('#questionCount');
const nextButton = document.querySelector('#nextQuestion');
const scoreText = document.querySelector('#scoreText');
function showQuestion() {
    answered = false;
    const q = questions[currentQuestion];
    questionTitle.textContent = q.question;
    answerList.replaceChildren();
    feedback.textContent = '';
    questionCounter.textContent = `Pregunta ${currentQuestion + 1} de ${questions.length}`;
    scoreText.textContent = `Aciertos: ${score}`;
    q.answers.forEach((answer, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'answer-option';
        button.textContent = answer;
        button.addEventListener('click', () => checkAnswer(index));
        answerList.append(button);
    });
    nextButton.disabled = true;
    nextButton.textContent = 'Siguiente';
}
function checkAnswer(index) {
    if (answered || finished) return;
    answered = true;
    const q = questions[currentQuestion];
    const correct = index === q.correct;
    if (correct) score++;
    scoreText.textContent = `Aciertos: ${score}`;
    feedback.textContent = (correct ? '✓ Correcto. ' : '✗ Incorrecto. ') + q.explanation;
    answerList.querySelectorAll('button').forEach((button, i) => {
        button.disabled = true;
        if (i === q.correct) button.classList.add('correct');
        else if (i === index) button.classList.add('incorrect');
    });
    nextButton.disabled = false;
    nextButton.textContent = currentQuestion === questions.length - 1 ? 'Ver resultado' : 'Siguiente';
}
function showResult() {
    finished = true;
    questionCounter.textContent = 'Resultado final';
    questionTitle.textContent = `Obtuviste ${score} de ${questions.length} respuestas correctas.`;
    answerList.replaceChildren();
    feedback.textContent = score === questions.length ? '¡Excelente! Dominaste el tema.' : 'Puedes repasar el experimento e intentarlo nuevamente.';
    nextButton.textContent = 'Volver a intentar';
    nextButton.disabled = false;
}
nextButton.addEventListener('click', () => {
    if (finished) {
        currentQuestion = 0; score = 0; finished = false;
        showQuestion();
    } else if (answered) {
        currentQuestion++;
        if (currentQuestion < questions.length) showQuestion();
        else showResult();
    }
});
showQuestion();

// Vue 3: componente reutilizable para cada etapa del experimento.
// Las fotos se buscan en la ruta indicada en el JSON; si faltan, se avisa.
const StageCard = {
    props: { stage: { type: Object, required: true } },
    data() { return { failedPhotos: {} }; },
    computed: {
        photos() {
            const main = this.stage.photo ? [{ src: this.stage.photo, alt: this.stage.alt, caption: this.stage.caption }] : [];
            return main.concat(Array.isArray(this.stage.extraPhotos) ? this.stage.extraPhotos : []);
        }
    },
    template: `
        <article class="stage-card" aria-live="polite">
            <div class="stage-gallery">
                <figure class="stage-photo" v-for="(photo, index) in photos" v-bind:key="index">
                    <a v-if="photo.src && !failedPhotos[index]" v-bind:href="photo.src" target="_blank" rel="noopener" class="photo-link" v-bind:aria-label="'Abrir fotografía: ' + photo.alt">
                        <img v-bind:src="photo.src" v-bind:alt="photo.alt" v-on:error="failedPhotos[index] = true">
                        <span class="photo-expand">Ver foto completa ↗</span>
                    </a>
                    <div v-else class="photo-placeholder"><strong>Fotografía pendiente</strong><small>Se mostrará aquí al agregar la evidencia.</small></div>
                    <figcaption>{{ photo.caption }}</figcaption>
                </figure>
                <div v-if="!photos.length" class="photo-placeholder">No hay fotografías registradas para esta etapa.</div>
            </div>
            <div class="stage-copy">
                <span class="mini-label">{{ stage.label }}</span>
                <h3>{{ stage.title }}</h3>
                <p>{{ stage.summary }}</p>
                <ul><li v-for="(item, index) in stage.observations" v-bind:key="index">{{ item }}</li></ul>
            </div>
        </article>`
};

if (window.Vue) {
    Vue.createApp({
        components: { StageCard },
        data() {
            return { loading: true, error: '', stages: [], comparison: [], selectedId: 'antes' };
        },
        computed: {
            selectedStage() { return this.stages.find(stage => stage.id === this.selectedId); }
        },
        methods: {
            async loadData() {
                this.loading = true;
                this.error = '';
                try {
                    // Ruta relativa: funciona también en GitHub Pages.
                    const response = await fetch('./observaciones.json', { cache: 'no-cache' });
                    if (!response.ok) throw new Error('HTTP ' + response.status);
                    const data = await response.json();
                    if (!Array.isArray(data.stages) || !Array.isArray(data.comparison) ||
                        !['antes', 'durante', 'despues'].every(id => data.stages.some(s => s.id === id && Array.isArray(s.observations)))) {
                        throw new Error('Formato de datos inválido');
                    }
                    this.stages = data.stages;
                    this.comparison = data.comparison;
                    this.selectedId = 'antes';
                } catch (error) {
                    console.error('Error al cargar observaciones:', error);
                    this.error = 'No se pudieron cargar las observaciones. Abre el sitio desde un servidor local o GitHub Pages y vuelve a intentarlo.';
                } finally {
                    this.loading = false;
                }
            }
        },
        mounted() { this.loadData(); }
    }).mount('#experimentApp');
} else {
    document.querySelector('#experimentApp').removeAttribute('v-cloak');
    document.querySelector('#experimentApp').textContent = 'No se pudo iniciar Vue. Comprueba que la carpeta vendor esté junto a index.html.';
}
