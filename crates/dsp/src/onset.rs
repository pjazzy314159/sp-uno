use realfft::RealFftPlanner;
use rustfft::num_complex::Complex;
use sp_uno_proto::FFT_SIZE;

pub struct SuperFlux {
    fft: std::sync::Arc<dyn realfft::RealToComplex<f32>>,
    window: Vec<f32>,
    input: Vec<f32>,
    spectrum: Vec<Complex<f32>>,
    mag: Vec<f32>,
    prev: Vec<f32>,
    prev2: Vec<f32>,
    frames: usize,
}

impl SuperFlux {
    pub fn new() -> Self {
        let mut planner = RealFftPlanner::<f32>::new();
        let fft = planner.plan_fft_forward(FFT_SIZE);
        let mut window = vec![0.0f32; FFT_SIZE];
        for (i, w) in window.iter_mut().enumerate() {
            *w = 0.5 - 0.5 * (2.0 * std::f32::consts::PI * i as f32 / FFT_SIZE as f32).cos();
        }
        Self {
            spectrum: fft.make_output_vec(),
            input: fft.make_input_vec(),
            fft,
            window,
            mag: vec![0.0; FFT_SIZE / 2 + 1],
            prev: vec![0.0; FFT_SIZE / 2 + 1],
            prev2: vec![0.0; FFT_SIZE / 2 + 1],
            frames: 0,
        }
    }

    pub fn flux_for_history(&mut self, history: &[f32]) -> f32 {
        self.input.fill(0.0);
        let take = history.len().min(FFT_SIZE);
        let start = FFT_SIZE - take;
        self.input[start..].copy_from_slice(&history[history.len() - take..]);
        for (dst, w) in self.input.iter_mut().zip(self.window.iter()) {
            *dst *= *w;
        }
        let _ = self.fft.process(&mut self.input, &mut self.spectrum);
        for (m, c) in self.mag.iter_mut().zip(self.spectrum.iter()) {
            *m = (c.norm() + 1e-10).ln();
        }
        let mut flux = 0.0f32;
        if self.frames >= 2 {
            for i in 1..self.mag.len() {
                let local_max = max3(&self.prev2, i);
                let d = self.mag[i] - local_max;
                if d > 0.0 {
                    flux += d;
                }
            }
        }
        self.prev2.copy_from_slice(&self.prev);
        self.prev.copy_from_slice(&self.mag);
        self.frames += 1;
        flux
    }
}

fn max3(buf: &[f32], i: usize) -> f32 {
    let a = if i > 0 { buf[i - 1] } else { buf[i] };
    let b = buf[i];
    let c = if i + 1 < buf.len() {
        buf[i + 1]
    } else {
        buf[i]
    };
    a.max(b).max(c)
}

pub fn pick_onsets(flux: &[f32], hop_s: f32) -> Vec<f32> {
    if flux.len() < 3 {
        return Vec::new();
    }
    let mean = flux.iter().copied().sum::<f32>() / flux.len() as f32;
    let var = flux.iter().map(|v| (v - mean) * (v - mean)).sum::<f32>() / flux.len() as f32;
    let thresh = mean + 1.3 * var.sqrt() + 0.05;
    let mut peaks = Vec::new();
    let min_gap = (0.120 / hop_s).round() as usize;
    let mut last = 0usize;
    for i in 1..flux.len() - 1 {
        if flux[i] > thresh
            && flux[i] >= flux[i - 1]
            && flux[i] >= flux[i + 1]
            && (peaks.is_empty() || i - last >= min_gap)
        {
            peaks.push(i as f32 * hop_s);
            last = i;
        }
    }
    peaks
}
