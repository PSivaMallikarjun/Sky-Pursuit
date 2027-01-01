use std::io::{self, Read};

// Input is UTC day, region, precision, then eight triples (milliseconds, x, y).
fn score(input: &str) -> Option<(u32, u32)> {
    let mut parts = input.split_whitespace();
    let day: u32 = parts.next()?.parse().ok()?;
    let zone: u32 = parts.next()?.parse().ok()?;
    let precision: bool = parts.next()?.parse().ok()?;
    if zone > 4 {
        return None;
    }
    let mut seed = day
        .checked_add(zone * 31 + if precision { 10000 } else { 0 })?
        .wrapping_mul(2654435761);
    let mut random = || {
        seed = seed.wrapping_mul(1664525).wrapping_add(1013904223);
        seed as f64 / 4294967296.0
    };
    let (mut prev, mut x, mut y) = (0u32, 0.0f64, 24.0f64);
    let mut hits = 0;
    for i in 0..8 {
        let ms: u32 = parts.next()?.parse().ok()?;
        let px: f64 = parts.next()?.parse().ok()?;
        let py: f64 = parts.next()?.parse().ok()?;
        let dt = ms.checked_sub(prev)? as f64 / 1000.;
        // The client samples at frame boundaries with a maximum 50 ms step.
        let distance = if i == 0 { 100. } else { 95. };
        if !(-27.0..=27.0).contains(&px)
            || !(12.0..=62.0).contains(&py)
            || dt < distance / 136. - 0.052
            || dt > distance / 28.8 + 0.052
            || (px - x).abs() > 23. * dt + 0.03
            || (py - y).abs() > 12. * dt + 0.03
        {
            return None;
        }
        let gx = if i == 0 {
            0.
        } else {
            ((random() - 0.5) * 36. + 0.5).floor()
        };
        let gy = (19.5 + random() * 22.).floor();
        if (px - gx).hypot(py - gy) <= if precision { 5. } else { 7. } {
            hits += 1
        }
        (prev, x, y) = (ms, px, py);
    }
    if parts.next().is_some() || prev < 5625 {
        return None;
    }
    Some((hits, prev + 3000 * (8 - hits)))
}
fn main() {
    let mut s = String::new();
    io::stdin().read_to_string(&mut s).unwrap();
    if let Some((hits, ms)) = score(&s) {
        println!("{hits} {ms}")
    } else {
        std::process::exit(2)
    }
}
#[test]
fn rejects_invalid_runs() {
    let mut s = "20000 1 false".to_string();
    for i in 1..=8 {
        s.push_str(&format!(" {} 0 24", i * 1500));
    }
    let (n, t) = score(&s).unwrap();
    assert_eq!(t, 12000 + 3000 * (8 - n));
    for bad in ["10 0 24", "1500 NaN 24", "1500 0 70"] {
        assert!(score(&s.replacen("1500 0 24", bad, 1)).is_none())
    }
    assert!(score(&(s + " 1")).is_none());
}
