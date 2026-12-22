use std::sync::atomic::{AtomicUsize, Ordering};

/// Single-producer single-consumer ring. Capacity is a power of two.
pub struct SpscRing {
    buf: Vec<f32>,
    mask: usize,
    write: AtomicUsize,
    read: AtomicUsize,
}

impl SpscRing {
    pub fn with_capacity(min_capacity: usize) -> Self {
        let mut cap = 1usize;
        while cap < min_capacity.max(2) {
            cap <<= 1;
        }
        Self {
            buf: vec![0.0; cap],
            mask: cap - 1,
            write: AtomicUsize::new(0),
            read: AtomicUsize::new(0),
        }
    }

    pub fn capacity(&self) -> usize {
        self.mask
    }

    pub fn available(&self) -> usize {
        let w = self.write.load(Ordering::Acquire);
        let r = self.read.load(Ordering::Relaxed);
        w.wrapping_sub(r)
    }

    pub fn free_space(&self) -> usize {
        self.capacity() - self.available()
    }

    pub fn push_slice(&mut self, src: &[f32]) -> usize {
        let mut written = 0usize;
        for &sample in src {
            if self.free_space() == 0 {
                break;
            }
            let w = self.write.load(Ordering::Relaxed);
            self.buf[w & self.mask] = sample;
            self.write.store(w.wrapping_add(1), Ordering::Release);
            written += 1;
        }
        written
    }

    pub fn pop_slice(&mut self, dst: &mut [f32]) -> usize {
        let mut read_n = 0usize;
        for slot in dst.iter_mut() {
            if self.available() == 0 {
                break;
            }
            let r = self.read.load(Ordering::Relaxed);
            *slot = self.buf[r & self.mask];
            self.read.store(r.wrapping_add(1), Ordering::Release);
            read_n += 1;
        }
        read_n
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ring_round_trip() {
        let mut ring = SpscRing::with_capacity(8);
        assert_eq!(ring.push_slice(&[1.0, 2.0, 3.0]), 3);
        let mut out = [0.0; 3];
        assert_eq!(ring.pop_slice(&mut out), 3);
        assert_eq!(out, [1.0, 2.0, 3.0]);
    }
}
