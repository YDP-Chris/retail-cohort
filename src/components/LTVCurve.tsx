import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Download } from 'lucide-react';
import { exportChart } from '../utils/chartExport';
import type { LTVDataPoint } from '../types';

interface LTVCurveProps {
  data: LTVDataPoint[];
}

export const LTVCurve: React.FC<LTVCurveProps> = ({ data }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<{ visible: boolean; x: number; y: number; content: string }>({
    visible: false,
    x: 0,
    y: 0,
    content: ''
  });

  useEffect(() => {
    if (!data.length || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Dimensions
    const margin = { top: 40, right: 40, bottom: 60, left: 80 };
    const width = 800 - margin.left - margin.right;
    const height = 400 - margin.top - margin.bottom;

    svg.attr('width', width + margin.left + margin.right)
       .attr('height', height + margin.top + margin.bottom);

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Scales
    const xScale = d3.scaleLinear()
      .domain([0, d3.max(data, d => d.period) || 11])
      .range([0, width]);

    const yScale = d3.scaleLinear()
      .domain([0, d3.max(data, d => d.p75) || 100])
      .range([height, 0]);

    // Line generators
    const avgLine = d3.line<LTVDataPoint>()
      .x(d => xScale(d.period))
      .y(d => yScale(d.avgLTV))
      .curve(d3.curveCardinal);

    // Area generator for confidence band
    const area = d3.area<LTVDataPoint>()
      .x(d => xScale(d.period))
      .y0(d => yScale(d.p25))
      .y1(d => yScale(d.p75))
      .curve(d3.curveCardinal);

    // Add confidence band
    g.append('path')
      .datum(data)
      .attr('fill', '#e0f2fe')
      .attr('stroke', 'none')
      .attr('opacity', 0.6)
      .attr('d', area);

    // Add average LTV line
    g.append('path')
      .datum(data)
      .attr('fill', 'none')
      .attr('stroke', '#1e40af')
      .attr('stroke-width', 3)
      .attr('d', avgLine);

    // Add data points
    g.selectAll('.ltv-point')
      .data(data)
      .enter()
      .append('circle')
      .attr('class', 'ltv-point')
      .attr('cx', d => xScale(d.period))
      .attr('cy', d => yScale(d.avgLTV))
      .attr('r', 4)
      .attr('fill', '#1e40af')
      .attr('stroke', 'white')
      .attr('stroke-width', 2)
      .style('cursor', 'pointer')
      .on('mouseenter', function(event, d) {
        d3.select(this).attr('r', 6);

        const rect = (event.target as SVGCircleElement).getBoundingClientRect();
        setTooltip({
          visible: true,
          x: rect.left + rect.width / 2,
          y: rect.top - 10,
          content: `Month ${d.period}: $${d.avgLTV.toFixed(2)} avg LTV (25th: $${d.p25.toFixed(2)}, 75th: $${d.p75.toFixed(2)})`
        });
      })
      .on('mouseleave', function() {
        d3.select(this).attr('r', 4);
        setTooltip(prev => ({ ...prev, visible: false }));
      });

    // Add grid lines
    const xTicks = xScale.ticks(6);
    const yTicks = yScale.ticks(6);

    // Vertical grid lines
    g.selectAll('.grid-line-x')
      .data(xTicks)
      .enter()
      .append('line')
      .attr('class', 'grid-line-x')
      .attr('x1', d => xScale(d))
      .attr('x2', d => xScale(d))
      .attr('y1', 0)
      .attr('y2', height)
      .attr('stroke', '#f7fafc')
      .attr('stroke-width', 1);

    // Horizontal grid lines
    g.selectAll('.grid-line-y')
      .data(yTicks)
      .enter()
      .append('line')
      .attr('class', 'grid-line-y')
      .attr('x1', 0)
      .attr('x2', width)
      .attr('y1', d => yScale(d))
      .attr('y2', d => yScale(d))
      .attr('stroke', '#f7fafc')
      .attr('stroke-width', 1);

    // Add axes
    const xAxis = d3.axisBottom(xScale)
      .ticks(6)
      .tickFormat(d => `Month ${d}`);

    const yAxis = d3.axisLeft(yScale)
      .ticks(6)
      .tickFormat(d => `$${d}`);

    g.append('g')
      .attr('transform', `translate(0,${height})`)
      .call(xAxis)
      .selectAll('text')
      .style('font-size', '12px')
      .style('fill', '#4a5568');

    g.append('g')
      .call(yAxis)
      .selectAll('text')
      .style('font-size', '12px')
      .style('fill', '#4a5568');

    // Axis labels
    g.append('text')
      .attr('x', width / 2)
      .attr('y', height + 45)
      .attr('text-anchor', 'middle')
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#2d3748')
      .text('Months Since First Purchase');

    g.append('text')
      .attr('x', -height / 2)
      .attr('y', -50)
      .attr('text-anchor', 'middle')
      .attr('transform', `rotate(-90, ${-height / 2}, -50)`)
      .style('font-size', '14px')
      .style('font-weight', '600')
      .style('fill', '#2d3748')
      .text('Cumulative Revenue per Customer');

    // Legend
    const legend = g.append('g')
      .attr('transform', `translate(${width - 150}, 20)`);

    legend.append('line')
      .attr('x1', 0)
      .attr('x2', 20)
      .attr('y1', 0)
      .attr('y2', 0)
      .attr('stroke', '#1e40af')
      .attr('stroke-width', 3);

    legend.append('text')
      .attr('x', 25)
      .attr('y', 0)
      .attr('dy', '0.35em')
      .style('font-size', '12px')
      .style('fill', '#2d3748')
      .text('Average LTV');

    legend.append('rect')
      .attr('x', 0)
      .attr('y', 10)
      .attr('width', 20)
      .attr('height', 8)
      .attr('fill', '#e0f2fe')
      .attr('opacity', 0.6);

    legend.append('text')
      .attr('x', 25)
      .attr('y', 14)
      .attr('dy', '0.35em')
      .style('font-size', '12px')
      .style('fill', '#2d3748')
      .text('25th-75th Percentile');

  }, [data]);

  const handleExport = () => {
    if (svgRef.current) {
      exportChart(svgRef.current, 'ltv-curve.png');
    }
  };

  return (
    <div className="relative">
      <div className="flex justify-end mb-4">
        <button
          onClick={handleExport}
          className="flex items-center gap-2 px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
        >
          <Download className="w-4 h-4" />
          Export PNG
        </button>
      </div>

      <div className="overflow-x-auto">
        <svg ref={svgRef} className="block mx-auto" />
      </div>

      {tooltip.visible && (
        <div
          className="chart-tooltip"
          style={{
            left: tooltip.x,
            top: tooltip.y,
            transform: 'translate(-50%, -100%)'
          }}
        >
          {tooltip.content}
        </div>
      )}
    </div>
  );
};