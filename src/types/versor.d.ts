declare module "versor" {
  type Vec3 = [number, number, number];
  type Quaternion = [number, number, number, number];
  type Rotation = [number, number, number];

  /**
   * Returns a quaternion from Euler rotation angles [λ, φ, γ] in degrees.
   */
  function versor(rotation: Rotation): Quaternion;

  namespace versor {
    /** Converts spherical coordinates [λ, φ] to Cartesian [x, y, z]. */
    function cartesian(spherical: [number, number]): Vec3;

    /** Multiplies two quaternions q0 * q1. */
    function multiply(q0: Quaternion, q1: Quaternion): Quaternion;

    /**
     * Returns the quaternion that rotates from v0 to v1.
     * Optional third argument t for interpolation.
     */
    function delta(v0: Vec3, v1: Vec3, t?: number): Quaternion;

    /** Converts a quaternion back to Euler rotation angles [λ, φ, γ]. */
    function rotation(q: Quaternion): Rotation;

    /** Returns a slerp interpolator between two Euler rotations. */
    function interpolate(r0: Rotation, r1: Rotation): (t: number) => Rotation;
  }

  export = versor;
}
